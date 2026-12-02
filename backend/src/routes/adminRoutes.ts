import { Router } from 'express';
import { z } from 'zod';
import type { AppConfig } from '../config/env.js';
import { createAuthMiddleware, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { PortfolioRepository } from '../repositories/portfolioRepository.js';
import { UserRepository } from '../repositories/userRepository.js';
import { writeAuditLog } from '../services/audit.js';
import type { DbPool } from '../types/index.js';
import { NotFoundError } from '../utils/errors.js';

const statusSchema = z.object({
  status: z.enum(['active', 'suspended']),
});

export function createAdminRouter(deps: { db: DbPool; config: AppConfig }): Router {
  const router = Router();
  const users = new UserRepository();
  const portfolios = new PortfolioRepository();
  const authenticate = createAuthMiddleware(deps.config.jwtAccessSecret);

  router.use(authenticate, requireRole('admin'));

  router.get('/users', async (req, res, next) => {
    try {
      const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 50)));
      const offset = Math.max(0, Number(req.query.offset ?? 0));
      const list = await users.listUsers(deps.db, limit, offset);
      res.json({
        users: list.map((u) => ({
          id: u.id,
          email: u.email,
          full_name: u.full_name,
          username: u.username,
          role: u.role,
          status: u.status,
          email_verified: u.email_verified,
          created_at: u.created_at,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/users/:id/status', validateBody(statusSchema), async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status } = req.body as z.infer<typeof statusSchema>;
      const updated = await users.updateStatus(deps.db, String(req.params.id), status);
      if (!updated) throw new NotFoundError('Pengguna tidak ditemukan.');

      await writeAuditLog(deps.db, {
        actorUserId: req.user!.id,
        action: `admin.user_${status}`,
        targetType: 'user',
        targetId: updated.id,
        ipAddress: req.ip,
      });

      res.json({ id: updated.id, status: updated.status });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/items/:id/unpublish', async (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = await portfolios.adminUnpublish(deps.db, String(req.params.id));
      if (!updated) throw new NotFoundError('Item portfolio tidak ditemukan.');

      await writeAuditLog(deps.db, {
        actorUserId: req.user!.id,
        action: 'admin.item_unpublish',
        targetType: 'portfolio_item',
        targetId: updated.id,
        ipAddress: req.ip,
      });

      res.json({ id: updated.id, status: updated.status });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
