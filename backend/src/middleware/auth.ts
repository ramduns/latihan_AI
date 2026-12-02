import type { NextFunction, Request, Response } from 'express';
import type { AuthUser, UserRole } from '../types/index.js';
import { verifyAccessToken } from '../utils/crypto.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function createAuthMiddleware(jwtAccessSecret: string) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(new UnauthorizedError('Token autentikasi tidak ditemukan.'));
      return;
    }

    const token = header.slice(7).trim();
    try {
      req.user = verifyAccessToken(token, jwtAccessSecret);
      next();
    } catch {
      next(new UnauthorizedError('Token tidak valid atau sudah kedaluwarsa.'));
    }
  };
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError('Anda tidak memiliki izin untuk melakukan aksi ini.'));
      return;
    }
    next();
  };
}
