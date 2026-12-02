import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { AuthUser, UserRole } from '../types/index.js';

const BCRYPT_ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(user: AuthUser, secret: string): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, secret, {
    expiresIn: '15m',
  });
}

export function verifyAccessToken(token: string, secret: string): AuthUser {
  const payload = jwt.verify(token, secret) as { sub: string; email: string; role: UserRole };
  return {
    id: payload.sub,
    email: payload.email,
    role: payload.role,
  };
}

export function hashVisitor(ip: string, userAgent: string, salt: string): string {
  const dayBucket = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash('sha256')
    .update(`${ip}|${userAgent}|${dayBucket}|${salt}`)
    .digest('hex');
}
