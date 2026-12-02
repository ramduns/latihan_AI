import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { AppConfig } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { RateLimiterStore } from './middleware/rateLimit.js';
import { createAdminRouter } from './routes/adminRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createCmsRouter } from './routes/cmsRoutes.js';
import { createProfileRouter } from './routes/profileRoutes.js';
import { createPublicRouter } from './routes/publicRoutes.js';
import type { EmailProvider } from './services/email.js';
import type { StorageProvider } from './services/storage.js';
import type { DbPool } from './types/index.js';

export interface AppDependencies {
  db: DbPool;
  config: AppConfig;
  storage: StorageProvider;
  emailProvider: EmailProvider;
  rateLimiter?: RateLimiterStore;
}

export function createApp(deps: AppDependencies): Express {
  const app = express();
  const rateLimiter = deps.rateLimiter ?? new RateLimiterStore();

  if (deps.config.trustProxy) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: deps.config.corsOrigins ?? [deps.config.appUrl],
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/uploads', express.static(path.resolve(deps.config.uploadDir)));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(
    '/api/v1/auth',
    createAuthRouter({
      db: deps.db,
      config: deps.config,
      emailProvider: deps.emailProvider,
      rateLimiter,
    }),
  );

  app.use(
    '/api/v1/profile',
    createProfileRouter({
      db: deps.db,
      config: deps.config,
      storage: deps.storage,
    }),
  );

  app.use(
    '/api/v1/cms',
    createCmsRouter({
      db: deps.db,
      config: deps.config,
      storage: deps.storage,
    }),
  );

  app.use(
    '/api/v1/public',
    createPublicRouter({
      db: deps.db,
      config: deps.config,
      emailProvider: deps.emailProvider,
      rateLimiter,
    }),
  );

  app.use(
    '/api/v1/admin',
    createAdminRouter({
      db: deps.db,
      config: deps.config,
    }),
  );

  app.use(errorHandler);

  return app;
}
