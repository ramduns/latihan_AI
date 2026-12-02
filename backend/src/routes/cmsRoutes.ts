import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { LIMITS, type AppConfig } from '../config/env.js';
import { createAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AnalyticsRepository } from '../repositories/analyticsRepository.js';
import { ContactRepository } from '../repositories/contactRepository.js';
import { PortfolioRepository } from '../repositories/portfolioRepository.js';
import { UserRepository } from '../repositories/userRepository.js';
import { writeAuditLog } from '../services/audit.js';
import type { StorageProvider } from '../services/storage.js';
import type { DbPool, ItemStatus } from '../types/index.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  PayloadTooLargeError,
} from '../utils/errors.js';
import { detectMediaByMagicBytes } from '../utils/magicBytes.js';
import { sanitizePlainText, sanitizeRichText, slugify } from '../utils/sanitize.js';

const slugRegex = /^[a-z0-9-]+$/;

const createItemSchema = z.object({
  title: z.string().trim().min(3, 'Judul karya harus antara 3–120 karakter.').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(140)
    .regex(slugRegex, 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.')
    .optional(),
  summary: z.string().trim().max(300, 'Ringkasan maksimal 300 karakter.').nullable().optional(),
  description: z.string().trim().min(10, 'Deskripsi minimal 10 karakter.').max(10000),
  category: z.string().trim().min(1, 'Pilih atau masukkan kategori karya.').max(50),
  tags: z.array(z.string().trim().min(2).max(30)).max(LIMITS.MAX_TAGS_PER_ITEM).optional(),
  project_url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (u) => u === '' || u.startsWith('http://') || u.startsWith('https://'),
      'URL proyek harus diawali http:// atau https://.',
    )
    .nullable()
    .optional(),
  status: z.enum(['draft', 'published']).default('draft'),
});

const updateItemSchema = createItemSchema.partial();

const reorderSchema = z.object({
  ordered_ids: z.array(z.string().uuid()).min(1),
});

export function createCmsRouter(deps: {
  db: DbPool;
  config: AppConfig;
  storage: StorageProvider;
}): Router {
  const router = Router();
  const portfolios = new PortfolioRepository();
  const users = new UserRepository();
  const contacts = new ContactRepository();
  const analytics = new AnalyticsRepository();
  const authenticate = createAuthMiddleware(deps.config.jwtAccessSecret);

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: LIMITS.MAX_VIDEO_BYTES },
  });

  router.use(authenticate);

  async function requireOwnedItem(itemId: string, userId: string) {
    const item = await portfolios.findById(deps.db, itemId);
    if (!item) throw new NotFoundError('Item portfolio tidak ditemukan.');
    if (item.user_id !== userId) {
      throw new ForbiddenError('Anda tidak memiliki akses ke item portfolio ini.');
    }
    return item;
  }

  router.get('/items', async (req: AuthenticatedRequest, res, next) => {
    try {
      const statusParam = req.query.status as string | undefined;
      const status: ItemStatus | undefined =
        statusParam === 'draft' || statusParam === 'published' ? statusParam : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 50)));
      const offset = Math.max(0, Number(req.query.offset ?? 0));

      const items = await portfolios.listByOwner(deps.db, req.user!.id, {
        status,
        q,
        limit,
        offset,
      });

      res.json({ items });
    } catch (err) {
      next(err);
    }
  });

  router.post('/items', validateBody(createItemSchema), async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = req.body as z.infer<typeof createItemSchema>;
      if (body.status === 'published') {
        throw new BadRequestError(
          'Minimal 1 media utama wajib diunggah sebelum item dapat dipublikasikan.',
          'MEDIA_REQUIRED_FOR_PUBLISH',
        );
      }

      let finalSlug: string;
      if (body.slug) {
        const exists = await portfolios.slugExists(deps.db, req.user!.id, body.slug);
        if (exists) {
          throw new ConflictError('Slug sudah digunakan pada karya lain.', 'SLUG_CONFLICT');
        }
        finalSlug = body.slug;
      } else {
        const base = slugify(body.title);
        let candidate = base;
        let suffix = 2;
        while (await portfolios.slugExists(deps.db, req.user!.id, candidate)) {
          candidate = `${base}-${suffix}`;
          suffix += 1;
        }
        finalSlug = candidate;
      }

      const created = await deps.db.withTransaction(async (tx) => {
        const displayOrder = await portfolios.getNextDisplayOrder(tx, req.user!.id);
        const item = await portfolios.create(tx, {
          userId: req.user!.id,
          title: sanitizePlainText(body.title),
          slug: finalSlug,
          summary: body.summary ? sanitizePlainText(body.summary) : null,
          description: sanitizeRichText(body.description),
          category: sanitizePlainText(body.category),
          projectUrl: body.project_url && body.project_url !== '' ? body.project_url : null,
          status: 'draft',
          displayOrder,
        });

        if (body.tags && body.tags.length > 0) {
          await portfolios.syncTags(tx, item.id, body.tags.map(sanitizePlainText));
        }

        await writeAuditLog(tx, {
          actorUserId: req.user!.id,
          action: 'portfolio.create',
          targetType: 'portfolio_item',
          targetId: item.id,
          ipAddress: req.ip,
        });

        return item;
      });

      const hydrated = await portfolios.findById(deps.db, created.id);
      res.status(201).json({ item: hydrated });
    } catch (err) {
      next(err);
    }
  });

  router.put('/items/reorder', validateBody(reorderSchema), async (req: AuthenticatedRequest, res, next) => {
    try {
      const { ordered_ids } = req.body as z.infer<typeof reorderSchema>;
      const ownedItems = await portfolios.listByOwner(deps.db, req.user!.id, { limit: 500 });
      const ownedSet = new Set(ownedItems.map((i) => i.id));

      for (const id of ordered_ids) {
        if (!ownedSet.has(id)) {
          throw new ForbiddenError('Daftar urutan memuat item yang bukan milik Anda.');
        }
      }

      await deps.db.withTransaction(async (tx) => {
        await portfolios.reorder(tx, req.user!.id, ordered_ids);
      });

      res.json({ message: 'Urutan item portfolio berhasil diperbarui.' });
    } catch (err) {
      next(err);
    }
  });

  router.get('/items/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const item = await requireOwnedItem(String(req.params.id), req.user!.id);
      res.json({ item });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/items/:id', validateBody(updateItemSchema), async (req: AuthenticatedRequest, res, next) => {
    try {
      const item = await requireOwnedItem(String(req.params.id), req.user!.id);
      const body = req.body as z.infer<typeof updateItemSchema>;

      if (body.slug && body.slug !== item.slug) {
        const exists = await portfolios.slugExists(deps.db, req.user!.id, body.slug, item.id);
        if (exists) {
          throw new ConflictError('Slug sudah digunakan pada karya lain.', 'SLUG_CONFLICT');
        }
      }

      if (body.status === 'published') {
        const mediaCount = await portfolios.countMediaByItem(deps.db, item.id);
        if (mediaCount < 1) {
          throw new BadRequestError(
            'Minimal 1 media utama wajib diunggah sebelum item dapat dipublikasikan.',
            'MEDIA_REQUIRED_FOR_PUBLISH',
          );
        }
      }

      await deps.db.withTransaction(async (tx) => {
        await portfolios.update(tx, item.id, req.user!.id, {
          title: body.title ? sanitizePlainText(body.title) : undefined,
          slug: body.slug,
          summary:
            body.summary !== undefined
              ? body.summary === null
                ? null
                : sanitizePlainText(body.summary)
              : undefined,
          description: body.description ? sanitizeRichText(body.description) : undefined,
          category: body.category ? sanitizePlainText(body.category) : undefined,
          projectUrl:
            body.project_url !== undefined
              ? body.project_url === '' || body.project_url === null
                ? null
                : body.project_url
              : undefined,
          status: body.status,
        });

        if (body.tags !== undefined) {
          await portfolios.syncTags(tx, item.id, body.tags.map(sanitizePlainText));
        }

        await writeAuditLog(tx, {
          actorUserId: req.user!.id,
          action: 'portfolio.update',
          targetType: 'portfolio_item',
          targetId: item.id,
          ipAddress: req.ip,
          metadata: { status: body.status ?? item.status },
        });
      });

      const updated = await portfolios.findById(deps.db, item.id);
      res.json({ item: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/items/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const item = await requireOwnedItem(String(req.params.id), req.user!.id);
      const mediaList = await portfolios.listMediaByItem(deps.db, item.id);
      const totalBytes = mediaList.reduce((acc, m) => acc + Number(m.size_bytes), 0);

      await deps.db.withTransaction(async (tx) => {
        await portfolios.delete(tx, item.id, req.user!.id);
        if (totalBytes > 0) {
          await users.adjustStorageUsed(tx, req.user!.id, -totalBytes);
        }
        await writeAuditLog(tx, {
          actorUserId: req.user!.id,
          action: 'portfolio.delete',
          targetType: 'portfolio_item',
          targetId: item.id,
          ipAddress: req.ip,
        });
      });

      await Promise.all(mediaList.map((m) => deps.storage.delete(m.storage_key)));

      res.json({ message: 'Item portfolio berhasil dihapus.' });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/items/:id/media',
    upload.single('file'),
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const item = await requireOwnedItem(String(req.params.id), req.user!.id);
        if (!req.file) {
          throw new BadRequestError('File media wajib diunggah.');
        }

        const detected = detectMediaByMagicBytes(req.file.buffer);
        if (!detected) {
          throw new BadRequestError(
            'Format file tidak valid atau tidak didukung. Gunakan JPG, PNG, WebP, GIF, MP4, atau WebM.',
            'INVALID_MEDIA_TYPE',
          );
        }

        if (detected.mediaType === 'image' && req.file.size > LIMITS.MAX_IMAGE_BYTES) {
          throw new PayloadTooLargeError('Ukuran gambar maksimal 10 MB.');
        }

        if (detected.mediaType === 'video' && req.file.size > LIMITS.MAX_VIDEO_BYTES) {
          throw new PayloadTooLargeError('Ukuran video maksimal 50 MB.');
        }

        const currentCount = await portfolios.countMediaByItem(deps.db, item.id);
        if (currentCount >= LIMITS.MAX_GALLERY_MEDIA_PER_ITEM) {
          throw new BadRequestError(
            `Maksimal ${LIMITS.MAX_GALLERY_MEDIA_PER_ITEM} file media per item portfolio.`,
            'MEDIA_LIMIT_EXCEEDED',
          );
        }

        const owner = await users.findById(deps.db, req.user!.id);
        const usedBytes = Number(owner?.storage_used_bytes ?? 0);
        if (usedBytes + req.file.size > LIMITS.CREATOR_STORAGE_QUOTA_BYTES) {
          throw new PayloadTooLargeError(
            'Kuota penyimpanan 500 MB telah penuh. Hapus media lama terlebih dahulu.',
            'STORAGE_QUOTA_EXCEEDED',
          );
        }

        const saved = await deps.storage.save(req.file.buffer, 'portfolio', detected.extension);
        const isPrimary = req.body?.is_primary === 'true' || currentCount === 0;

        try {
          const asset = await deps.db.withTransaction(async (tx) => {
            const created = await portfolios.addMediaAsset(tx, {
              portfolioItemId: item.id,
              userId: req.user!.id,
              mediaType: detected.mediaType,
              isPrimary,
              storageKey: saved.storageKey,
              url: saved.url,
              mimeType: detected.mimeType,
              sizeBytes: req.file!.size,
              displayOrder: currentCount,
            });
            await users.adjustStorageUsed(tx, req.user!.id, req.file!.size);
            await writeAuditLog(tx, {
              actorUserId: req.user!.id,
              action: 'media.upload',
              targetType: 'media_asset',
              targetId: created.id,
              ipAddress: req.ip,
              metadata: { size_bytes: req.file!.size, mime_type: detected.mimeType },
            });
            return created;
          });

          res.status(201).json({ media: asset });
        } catch (err) {
          await deps.storage.delete(saved.storageKey);
          throw err;
        }
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete('/items/:id/media/:mediaId', async (req: AuthenticatedRequest, res, next) => {
    try {
      const item = await requireOwnedItem(String(req.params.id), req.user!.id);
      const media = await portfolios.findMediaById(deps.db, String(req.params.mediaId));
      if (!media || media.portfolio_item_id !== item.id) {
        throw new NotFoundError('Media tidak ditemukan.');
      }

      await deps.db.withTransaction(async (tx) => {
        await portfolios.deleteMediaAsset(tx, media.id, req.user!.id);
        await users.adjustStorageUsed(tx, req.user!.id, -Number(media.size_bytes));
        await writeAuditLog(tx, {
          actorUserId: req.user!.id,
          action: 'media.delete',
          targetType: 'media_asset',
          targetId: media.id,
          ipAddress: req.ip,
        });
      });

      await deps.storage.delete(media.storage_key);
      res.json({ message: 'Media berhasil dihapus.' });
    } catch (err) {
      next(err);
    }
  });

  router.get('/messages', async (req: AuthenticatedRequest, res, next) => {
    try {
      const [messages, unreadCount] = await Promise.all([
        contacts.listByRecipient(deps.db, req.user!.id),
        contacts.countUnread(deps.db, req.user!.id),
      ]);
      res.json({ messages, unread_count: unreadCount });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/messages/:id/read', async (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = await contacts.markAsRead(deps.db, String(req.params.id), req.user!.id);
      if (!updated) throw new NotFoundError('Pesan tidak ditemukan.');
      res.json({ message: updated });
    } catch (err) {
      next(err);
    }
  });

  router.get('/analytics', async (req: AuthenticatedRequest, res, next) => {
    try {
      const days = Math.min(365, Math.max(1, Number(req.query.days ?? 30)));
      const [summary, unreadMessages, items] = await Promise.all([
        analytics.getSummary(deps.db, req.user!.id, days),
        contacts.countUnread(deps.db, req.user!.id),
        portfolios.listByOwner(deps.db, req.user!.id, { limit: 500 }),
      ]);

      const publishedCount = items.filter((i) => i.status === 'published').length;
      const draftCount = items.length - publishedCount;

      res.json({
        published_count: publishedCount,
        draft_count: draftCount,
        unread_messages: unreadMessages,
        total_views: summary.totalViews,
        views_last_period: summary.viewsLastPeriod,
        top_items: summary.topItems,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
