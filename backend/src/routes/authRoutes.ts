import { Router } from 'express';
import { z } from 'zod';
import { LIMITS, type AppConfig } from '../config/env.js';
import { createAuthMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { createRateLimitMiddleware, RateLimiterStore } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { TokenRepository } from '../repositories/tokenRepository.js';
import { UserRepository } from '../repositories/userRepository.js';
import { writeAuditLog } from '../services/audit.js';
import type { EmailProvider } from '../services/email.js';
import type { DbPool } from '../types/index.js';
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  signAccessToken,
  verifyPassword,
} from '../utils/crypto.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../utils/errors.js';

const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Nama lengkap harus antara 2–100 karakter.').max(100),
    email: z.string().trim().email('Format email tidak valid.').max(255).toLowerCase(),
    password: z
      .string()
      .min(8, 'Password minimal 8 karakter dengan kombinasi huruf dan angka.')
      .max(128)
      .regex(/[a-zA-Z]/, 'Password minimal 8 karakter dengan kombinasi huruf dan angka.')
      .regex(/[0-9]/, 'Password minimal 8 karakter dengan kombinasi huruf dan angka.'),
    confirm_password: z.string(),
  })
  .refine((d) => d.password === d.confirm_password, {
    path: ['confirm_password'],
    message: 'Konfirmasi password tidak cocok.',
  });

const verifyEmailSchema = z.object({
  token: z.string().min(10, 'Token verifikasi tidak valid.'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid.').toLowerCase(),
  password: z.string().min(1, 'Password wajib diisi.'),
});

const refreshSchema = z.object({
  refresh_token: z.string().min(10).optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Format email tidak valid.').toLowerCase(),
});

const resetPasswordSchema = z
  .object({
    token: z.string().min(10, 'Token reset password tidak valid.'),
    password: z
      .string()
      .min(8, 'Password minimal 8 karakter dengan kombinasi huruf dan angka.')
      .max(128)
      .regex(/[a-zA-Z]/)
      .regex(/[0-9]/),
    confirm_password: z.string(),
  })
  .refine((d) => d.password === d.confirm_password, {
    path: ['confirm_password'],
    message: 'Konfirmasi password tidak cocok.',
  });

export function createAuthRouter(deps: {
  db: DbPool;
  config: AppConfig;
  emailProvider: EmailProvider;
  rateLimiter: RateLimiterStore;
}): Router {
  const router = Router();
  const users = new UserRepository();
  const tokens = new TokenRepository();
  const authenticate = createAuthMiddleware(deps.config.jwtAccessSecret);

  const loginRateLimit = createRateLimitMiddleware(deps.rateLimiter, {
    prefix: 'login',
    max: LIMITS.LOGIN_RATE_LIMIT_MAX,
    windowMs: LIMITS.LOGIN_RATE_LIMIT_WINDOW_MS,
    keyFn: (req) => `${req.ip ?? 'unknown'}:${String(req.body?.email ?? '').toLowerCase()}`,
    message: 'Terlalu banyak percobaan login gagal. Coba lagi dalam 15 menit.',
  });

  router.post('/register', validateBody(registerSchema), async (req, res, next) => {
    try {
      const { full_name, email, password } = req.body as z.infer<typeof registerSchema>;
      const existing = await users.findByEmail(deps.db, email);
      if (existing) {
        throw new ConflictError('Email sudah terdaftar.', 'EMAIL_ALREADY_EXISTS');
      }

      const passwordHash = await hashPassword(password);
      const rawVerifyToken = generateOpaqueToken();

      const createdUser = await deps.db.withTransaction(async (tx) => {
        const user = await users.create(tx, {
          email,
          passwordHash,
          fullName: full_name,
          emailVerified: false,
        });

        await tokens.create(tx, {
          userId: user.id,
          tokenHash: hashToken(rawVerifyToken),
          type: 'email_verify',
          expiresAt: new Date(Date.now() + LIMITS.EMAIL_VERIFY_TTL_MS),
        });

        await writeAuditLog(tx, {
          actorUserId: user.id,
          action: 'auth.register',
          targetType: 'user',
          targetId: user.id,
          ipAddress: req.ip,
        });

        return user;
      });

      await deps.emailProvider.send({
        to: createdUser.email,
        subject: 'Verifikasi Email Akun Portfolio CMS',
        text: `Halo ${createdUser.full_name},\n\nSilakan verifikasi email Anda melalui tautan berikut: ${deps.config.appUrl}/verify-email?token=${rawVerifyToken}\n\nTautan berlaku selama 24 jam.`,
      });

      res.status(201).json({
        message: 'Registrasi berhasil. Silakan cek email Anda untuk verifikasi akun.',
        user: {
          id: createdUser.id,
          email: createdUser.email,
          full_name: createdUser.full_name,
          email_verified: createdUser.email_verified,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/verify-email', validateBody(verifyEmailSchema), async (req, res, next) => {
    try {
      const { token } = req.body as z.infer<typeof verifyEmailSchema>;
      const tokenHash = hashToken(token);
      const record = await tokens.findValid(deps.db, tokenHash, 'email_verify');

      if (!record) {
        throw new BadRequestError('Token verifikasi tidak valid atau sudah kedaluwarsa.', 'INVALID_TOKEN');
      }

      await deps.db.withTransaction(async (tx) => {
        await users.markEmailVerified(tx, record.user_id);
        await tokens.markUsed(tx, record.id);
        await writeAuditLog(tx, {
          actorUserId: record.user_id,
          action: 'auth.verify_email',
          targetType: 'user',
          targetId: record.user_id,
          ipAddress: req.ip,
        });
      });

      res.json({ message: 'Email berhasil diverifikasi. Silakan masuk ke akun Anda.' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', loginRateLimit, validateBody(loginSchema), async (req, res, next) => {
    try {
      const { email, password } = req.body as z.infer<typeof loginSchema>;
      const user = await users.findByEmail(deps.db, email);

      if (!user || !user.password_hash) {
        await writeAuditLog(deps.db, {
          action: 'auth.login_failed',
          ipAddress: req.ip,
          metadata: { email },
        });
        throw new UnauthorizedError('Email atau password salah.', 'INVALID_CREDENTIALS');
      }

      const valid = await verifyPassword(password, user.password_hash);
      if (!valid) {
        await writeAuditLog(deps.db, {
          actorUserId: user.id,
          action: 'auth.login_failed',
          ipAddress: req.ip,
        });
        throw new UnauthorizedError('Email atau password salah.', 'INVALID_CREDENTIALS');
      }

      if (user.status === 'suspended') {
        throw new ForbiddenError('Akun Anda sedang dinonaktifkan.', 'ACCOUNT_SUSPENDED');
      }

      if (!user.email_verified) {
        throw new ForbiddenError('Email belum diverifikasi. Silakan cek kotak masuk Anda.', 'EMAIL_NOT_VERIFIED');
      }

      const accessToken = signAccessToken(
        { id: user.id, email: user.email, role: user.role },
        deps.config.jwtAccessSecret,
      );
      const rawRefreshToken = generateOpaqueToken();

      await deps.db.withTransaction(async (tx) => {
        await tokens.create(tx, {
          userId: user.id,
          tokenHash: hashToken(rawRefreshToken),
          type: 'refresh',
          expiresAt: new Date(Date.now() + LIMITS.REFRESH_TOKEN_TTL_MS),
        });
        await writeAuditLog(tx, {
          actorUserId: user.id,
          action: 'auth.login_success',
          targetType: 'user',
          targetId: user.id,
          ipAddress: req.ip,
        });
      });

      res.cookie('refresh_token', rawRefreshToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: deps.config.nodeEnv === 'production',
        maxAge: LIMITS.REFRESH_TOKEN_TTL_MS,
      });

      res.json({
        access_token: accessToken,
        refresh_token: rawRefreshToken,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          username: user.username,
          role: user.role,
          theme: user.theme,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/refresh', validateBody(refreshSchema), async (req, res, next) => {
    try {
      const rawToken =
        (req.body as z.infer<typeof refreshSchema>).refresh_token ??
        (req.cookies?.refresh_token as string | undefined);

      if (!rawToken) {
        throw new UnauthorizedError('Refresh token tidak ditemukan.');
      }

      const existing = await tokens.findValid(deps.db, hashToken(rawToken), 'refresh');
      if (!existing) {
        throw new UnauthorizedError('Refresh token tidak valid atau kedaluwarsa.');
      }

      const user = await users.findById(deps.db, existing.user_id);
      if (!user || user.status === 'suspended') {
        throw new UnauthorizedError('Akun tidak aktif.');
      }

      const nextRefresh = generateOpaqueToken();
      await deps.db.withTransaction(async (tx) => {
        await tokens.markUsed(tx, existing.id);
        await tokens.create(tx, {
          userId: user.id,
          tokenHash: hashToken(nextRefresh),
          type: 'refresh',
          expiresAt: new Date(Date.now() + LIMITS.REFRESH_TOKEN_TTL_MS),
        });
      });

      const accessToken = signAccessToken(
        { id: user.id, email: user.email, role: user.role },
        deps.config.jwtAccessSecret,
      );

      res.cookie('refresh_token', nextRefresh, {
        httpOnly: true,
        sameSite: 'lax',
        secure: deps.config.nodeEnv === 'production',
        maxAge: LIMITS.REFRESH_TOKEN_TTL_MS,
      });

      res.json({
        access_token: accessToken,
        refresh_token: nextRefresh,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', authenticate, async (req: AuthenticatedRequest, res, next) => {
    try {
      if (req.user) {
        await tokens.revokeAllForUser(deps.db, req.user.id, 'refresh');
      }
      res.clearCookie('refresh_token');
      res.json({ message: 'Logout berhasil.' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/forgot-password', validateBody(forgotPasswordSchema), async (req, res, next) => {
    try {
      const { email } = req.body as z.infer<typeof forgotPasswordSchema>;
      const user = await users.findByEmail(deps.db, email);

      if (user) {
        const rawReset = generateOpaqueToken();
        await tokens.create(deps.db, {
          userId: user.id,
          tokenHash: hashToken(rawReset),
          type: 'password_reset',
          expiresAt: new Date(Date.now() + LIMITS.PASSWORD_RESET_TTL_MS),
        });

        await deps.emailProvider.send({
          to: user.email,
          subject: 'Reset Password Portfolio CMS',
          text: `Gunakan tautan berikut untuk mengatur ulang password Anda (berlaku 1 jam): ${deps.config.appUrl}/reset-password?token=${rawReset}`,
        });
      }

      // Generic response to avoid leaking registered emails
      res.json({
        message: 'Jika email terdaftar, instruksi reset password telah dikirim.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/reset-password', validateBody(resetPasswordSchema), async (req, res, next) => {
    try {
      const { token, password } = req.body as z.infer<typeof resetPasswordSchema>;
      const record = await tokens.findValid(deps.db, hashToken(token), 'password_reset');

      if (!record) {
        throw new BadRequestError('Token reset password tidak valid atau sudah kedaluwarsa.', 'INVALID_TOKEN');
      }

      const newHash = await hashPassword(password);
      await deps.db.withTransaction(async (tx) => {
        await users.updatePassword(tx, record.user_id, newHash);
        await tokens.markUsed(tx, record.id);
        await tokens.revokeAllForUser(tx, record.user_id, 'refresh');
        await writeAuditLog(tx, {
          actorUserId: record.user_id,
          action: 'auth.reset_password',
          targetType: 'user',
          targetId: record.user_id,
          ipAddress: req.ip,
        });
      });

      res.json({ message: 'Password berhasil diperbarui. Silakan masuk dengan password baru.' });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
