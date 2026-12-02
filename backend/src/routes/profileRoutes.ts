import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { LIMITS, RESERVED_USERNAMES, type AppConfig } from '../config/env.js';
import { createAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { UserRepository } from '../repositories/userRepository.js';
import type { StorageProvider } from '../services/storage.js';
import type { DbPool } from '../types/index.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';
import { detectMediaByMagicBytes } from '../utils/magicBytes.js';
import { sanitizePlainText } from '../utils/sanitize.js';

const socialLinkSchema = z
  .string()
  .trim()
  .url('URL social link tidak valid.')
  .refine((u) => u.startsWith('https://'), 'URL social link harus diawali https://')
  .optional()
  .or(z.literal(''));

const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username harus 3–30 karakter.')
    .max(30)
    .regex(/^[a-z0-9_-]+$/, 'Username hanya boleh berisi huruf kecil, angka, - dan _.')
    .optional(),
  display_name: z.string().trim().min(2, 'Nama tampilan harus 2–80 karakter.').max(80).optional(),
  headline: z.string().trim().max(120).nullable().optional(),
  bio: z.string().trim().max(1000).nullable().optional(),
  social_links: z
    .object({
      github: socialLinkSchema,
      linkedin: socialLinkSchema,
      dribbble: socialLinkSchema,
      behance: socialLinkSchema,
      instagram: socialLinkSchema,
      website: socialLinkSchema,
    })
    .optional(),
  theme: z.enum(['light', 'dark']).optional(),
});

export function createProfileRouter(deps: {
  db: DbPool;
  config: AppConfig;
  storage: StorageProvider;
}): Router {
  const router = Router();
  const users = new UserRepository();
  const authenticate = createAuthMiddleware(deps.config.jwtAccessSecret);
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: LIMITS.MAX_AVATAR_BYTES },
  });

  router.use(authenticate);

  router.get('/me', async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = await users.findById(deps.db, req.user!.id);
      if (!user) throw new NotFoundError('Pengguna tidak ditemukan.');

      res.json({
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        username: user.username,
        display_name: user.display_name,
        headline: user.headline,
        bio: user.bio,
        avatar_url: user.avatar_url,
        social_links: user.social_links,
        theme: user.theme,
        role: user.role,
        storage_used_bytes: Number(user.storage_used_bytes),
        storage_quota_bytes: LIMITS.CREATOR_STORAGE_QUOTA_BYTES,
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/me', validateBody(updateProfileSchema), async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = req.body as z.infer<typeof updateProfileSchema>;

      if (body.username) {
        if (RESERVED_USERNAMES.has(body.username)) {
          throw new BadRequestError('Username tersebut tidak dapat digunakan (reserved).', 'RESERVED_USERNAME');
        }
        const existing = await users.findByUsername(deps.db, body.username);
        if (existing && existing.id !== req.user!.id) {
          throw new ConflictError('Username sudah digunakan oleh kreator lain.', 'USERNAME_TAKEN');
        }
      }

      const updated = await users.updateProfile(deps.db, req.user!.id, {
        username: body.username,
        displayName: body.display_name ? sanitizePlainText(body.display_name) : undefined,
        headline:
          body.headline !== undefined
            ? body.headline === null
              ? null
              : sanitizePlainText(body.headline)
            : undefined,
        bio:
          body.bio !== undefined
            ? body.bio === null
              ? null
              : sanitizePlainText(body.bio)
            : undefined,
        socialLinks: body.social_links,
        theme: body.theme,
      });

      if (!updated) throw new NotFoundError('Pengguna tidak ditemukan.');

      res.json({
        id: updated.id,
        username: updated.username,
        display_name: updated.display_name,
        headline: updated.headline,
        bio: updated.bio,
        avatar_url: updated.avatar_url,
        social_links: updated.social_links,
        theme: updated.theme,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/me/avatar',
    upload.single('file'),
    async (req: AuthenticatedRequest, res, next) => {
      try {
        if (!req.file) {
          throw new BadRequestError('File avatar wajib diunggah.');
        }

        const detected = detectMediaByMagicBytes(req.file.buffer);
        if (
          !detected ||
          detected.mediaType !== 'image' ||
          !['jpg', 'png', 'webp'].includes(detected.extension)
        ) {
          throw new BadRequestError(
            'Format avatar harus JPG, PNG, atau WebP dengan ukuran maksimal 2 MB.',
            'INVALID_MEDIA_TYPE',
          );
        }

        const saved = await deps.storage.save(req.file.buffer, 'avatars', detected.extension);
        const updated = await users.updateAvatar(deps.db, req.user!.id, saved.url);

        res.json({ avatar_url: updated?.avatar_url ?? saved.url });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
