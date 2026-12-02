import dotenv from 'dotenv';

dotenv.config();

export interface AppConfig {
  port: number;
  nodeEnv: string;
  appUrl: string;
  corsOrigins: string[];
  trustProxy: boolean;
  apiUrl: string;
  databaseUrl: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  analyticsSalt: string;
  uploadDir: string;
}

export const RESERVED_USERNAMES = new Set([
  'admin',
  'api',
  'dashboard',
  'login',
  'register',
  'forgot-password',
  'reset-password',
  'settings',
  'assets',
  'uploads',
  'public',
  'oauth',
  'health',
]);

export const LIMITS = {
  MAX_AVATAR_BYTES: 2 * 1024 * 1024, // 2 MB
  MAX_IMAGE_BYTES: 10 * 1024 * 1024, // 10 MB
  MAX_VIDEO_BYTES: 50 * 1024 * 1024, // 50 MB
  CREATOR_STORAGE_QUOTA_BYTES: 500 * 1024 * 1024, // 500 MB
  MAX_GALLERY_MEDIA_PER_ITEM: 10,
  MAX_TAGS_PER_ITEM: 10,
  LOGIN_RATE_LIMIT_MAX: 5,
  LOGIN_RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  CONTACT_RATE_LIMIT_MAX: 3,
  CONTACT_RATE_LIMIT_WINDOW_MS: 10 * 60 * 1000, // 10 minutes
  EMAIL_VERIFY_TTL_MS: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_RESET_TTL_MS: 60 * 60 * 1000, // 1 hour
  REFRESH_TOKEN_TTL_MS: 7 * 24 * 60 * 60 * 1000, // 7 days
} as const;

export function loadConfig(): AppConfig {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const jwtAccessSecret = process.env.JWT_ACCESS_SECRET;
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;

  if (nodeEnv === 'production' && (!jwtAccessSecret || !jwtRefreshSecret)) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be set in production.');
  }

  return {
    port: Number(process.env.PORT ?? 4000),
    nodeEnv,
    appUrl: process.env.APP_URL ?? 'http://localhost:5173',
    // Daftar origin yang diizinkan CORS (pisahkan dengan koma). Default: hanya APP_URL.
    corsOrigins: (process.env.CORS_ORIGINS ?? process.env.APP_URL ?? 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    // true bila berjalan di belakang reverse proxy (Traefik) agar req.ip membaca X-Forwarded-For.
    trustProxy: process.env.TRUST_PROXY === 'true',
    apiUrl: process.env.API_URL ?? 'http://localhost:4000',
    databaseUrl: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/portfolio_cms',
    jwtAccessSecret: jwtAccessSecret ?? 'dev-only-access-secret-do-not-use-in-prod-32chars',
    jwtRefreshSecret: jwtRefreshSecret ?? 'dev-only-refresh-secret-do-not-use-in-prod-32chars',
    analyticsSalt: process.env.ANALYTICS_SALT ?? 'dev-analytics-salt',
    uploadDir: process.env.UPLOAD_DIR ?? './uploads',
  };
}
