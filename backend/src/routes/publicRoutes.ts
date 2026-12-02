import { Router } from 'express';
import { z } from 'zod';
import { LIMITS, type AppConfig } from '../config/env.js';
import { createRateLimitMiddleware, RateLimiterStore } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { AnalyticsRepository } from '../repositories/analyticsRepository.js';
import { ContactRepository } from '../repositories/contactRepository.js';
import { PortfolioRepository } from '../repositories/portfolioRepository.js';
import { UserRepository } from '../repositories/userRepository.js';
import type { EmailProvider } from '../services/email.js';
import type { DbPool, PublicProfile } from '../types/index.js';
import { hashVisitor } from '../utils/crypto.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import { sanitizePlainText } from '../utils/sanitize.js';

const contactSchema = z.object({
  sender_name: z.string().trim().min(2, 'Nama pengirim minimal 2 karakter.').max(100),
  sender_email: z.string().trim().email('Format email tidak valid.').max(255),
  subject: z.string().trim().min(3, 'Subjek minimal 3 karakter.').max(150),
  message: z.string().trim().min(10, 'Pesan minimal 10 karakter.').max(2000),
  website_hp: z.string().optional(), // Honeypot field (must stay empty)
});

const trackSchema = z.object({
  username: z.string().trim().min(3).max(30),
  item_slug: z.string().trim().max(140).optional(),
  event_type: z.enum(['profile_view', 'item_view', 'project_click']),
});

const BOT_UA_REGEX = /(bot|crawler|spider|slurp|curl|wget|headless)/i;

export function createPublicRouter(deps: {
  db: DbPool;
  config: AppConfig;
  emailProvider: EmailProvider;
  rateLimiter: RateLimiterStore;
}): Router {
  const router = Router();
  const users = new UserRepository();
  const portfolios = new PortfolioRepository();
  const contacts = new ContactRepository();
  const analytics = new AnalyticsRepository();

  const contactRateLimit = createRateLimitMiddleware(deps.rateLimiter, {
    prefix: 'contact',
    max: LIMITS.CONTACT_RATE_LIMIT_MAX,
    windowMs: LIMITS.CONTACT_RATE_LIMIT_WINDOW_MS,
    message: 'Terlalu banyak pesan dikirim. Silakan tunggu beberapa menit.',
  });

  async function findActiveCreator(username: string) {
    const user = await users.findByUsername(deps.db, username);
    if (!user || user.status === 'suspended' || !user.username) {
      throw new NotFoundError('Kreator tidak ditemukan.');
    }
    const profile: PublicProfile = {
      username: user.username,
      display_name: user.display_name ?? user.full_name,
      headline: user.headline,
      bio: user.bio,
      avatar_url: user.avatar_url,
      social_links: user.social_links,
      theme: user.theme,
    };
    return { user, profile };
  }

  router.get('/creators/:username', async (req, res, next) => {
    try {
      const { user, profile } = await findActiveCreator(String(req.params.username));
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const tag = typeof req.query.tag === 'string' ? req.query.tag : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;

      const [filteredItems, allPublished] = await Promise.all([
        portfolios.listPublishedByCreator(deps.db, user.id, { category, tag, q }),
        portfolios.listPublishedByCreator(deps.db, user.id),
      ]);

      const categories = Array.from(new Set(allPublished.map((i) => i.category))).sort();
      const tags = Array.from(new Set(allPublished.flatMap((i) => i.tags ?? []))).sort();

      res.json({
        profile,
        items: filteredItems,
        filters: { categories, tags },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/creators/:username/items/:slug', async (req, res, next) => {
    try {
      const { user, profile } = await findActiveCreator(String(req.params.username));
      const item = await portfolios.findPublishedByUserAndSlug(
        deps.db,
        user.id,
        String(req.params.slug),
      );
      if (!item) {
        throw new NotFoundError('Karya portfolio tidak ditemukan.');
      }

      const primaryMedia = item.media?.find((m) => m.is_primary) ?? item.media?.[0];
      res.json({
        profile,
        item,
        seo: {
          title: `${item.title} — ${profile.display_name}`,
          description: item.summary ?? item.title,
          og_image: primaryMedia?.media_type === 'image' ? primaryMedia.url : profile.avatar_url,
          canonical_url: `${deps.config.appUrl}/${profile.username}/${item.slug}`,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/creators/:username/contact',
    contactRateLimit,
    validateBody(contactSchema),
    async (req, res, next) => {
      try {
        const body = req.body as z.infer<typeof contactSchema>;
        if (body.website_hp && body.website_hp.trim() !== '') {
          throw new BadRequestError('Permintaan ditolak oleh proteksi anti-spam.', 'SPAM_DETECTED');
        }

        const { user, profile } = await findActiveCreator(String(req.params.username));
        const saved = await contacts.create(deps.db, {
          recipientUserId: user.id,
          senderName: sanitizePlainText(body.sender_name),
          senderEmail: body.sender_email.toLowerCase(),
          subject: sanitizePlainText(body.subject),
          message: sanitizePlainText(body.message),
        });

        await deps.emailProvider.send({
          to: user.email,
          replyTo: body.sender_email,
          subject: `[Portfolio Contact] ${saved.subject}`,
          text: `Pesan baru dari ${saved.sender_name} (${saved.sender_email}) untuk portfolio /${profile.username}:\n\n${saved.message}`,
        });

        res.status(201).json({
          message: 'Pesan Anda berhasil dikirim kepada kreator.',
          id: saved.id,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post('/analytics/track', validateBody(trackSchema), async (req, res, next) => {
    try {
      const ua = req.headers['user-agent'] ?? '';
      if (BOT_UA_REGEX.test(ua)) {
        res.json({ recorded: false });
        return;
      }

      const body = req.body as z.infer<typeof trackSchema>;
      const { user } = await findActiveCreator(body.username);

      let portfolioItemId: string | null = null;
      if (body.item_slug) {
        const item = await portfolios.findPublishedByUserAndSlug(deps.db, user.id, body.item_slug);
        if (!item) {
          res.json({ recorded: false });
          return;
        }
        portfolioItemId = item.id;
      }

      const visitorHash = hashVisitor(req.ip ?? 'unknown', ua, deps.config.analyticsSalt);
      const recorded = await analytics.recordIfUniqueToday(deps.db, {
        creatorUserId: user.id,
        portfolioItemId,
        eventType: body.event_type,
        visitorHash,
      });

      res.json({ recorded });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
