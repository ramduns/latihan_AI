import type { NextFunction, Request, Response } from 'express';
import { TooManyRequestsError } from '../utils/errors.js';

interface Bucket {
  timestamps: number[];
}

export class RateLimiterStore {
  private readonly buckets = new Map<string, Bucket>();

  consume(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const cutoff = now - windowMs;
    const bucket = this.buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    if (bucket.timestamps.length >= maxRequests) {
      this.buckets.set(key, bucket);
      return false;
    }

    bucket.timestamps.push(now);
    this.buckets.set(key, bucket);
    return true;
  }

  clear(): void {
    this.buckets.clear();
  }
}

export function createRateLimitMiddleware(
  store: RateLimiterStore,
  options: {
    prefix: string;
    max: number;
    windowMs: number;
    keyFn?: (req: Request) => string;
    message?: string;
  },
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const identity = options.keyFn ? options.keyFn(req) : req.ip ?? 'unknown';
    const key = `${options.prefix}:${identity}`;
    const allowed = store.consume(key, options.max, options.windowMs);

    if (!allowed) {
      next(new TooManyRequestsError(options.message));
      return;
    }
    next();
  };
}
