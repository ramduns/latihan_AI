import crypto from 'node:crypto';
import type { DbClient } from '../types/index.js';

export type TokenType = 'email_verify' | 'password_reset' | 'refresh';

export interface AuthTokenRecord {
  id: string;
  user_id: string;
  token_hash: string;
  type: TokenType;
  expires_at: Date;
  used_at: Date | null;
  created_at: Date;
}

export class TokenRepository {
  async create(
    db: DbClient,
    input: { userId: string; tokenHash: string; type: TokenType; expiresAt: Date },
  ): Promise<AuthTokenRecord> {
    const id = crypto.randomUUID();
    const res = await db.query<AuthTokenRecord>(
      `INSERT INTO auth_tokens (id, user_id, token_hash, type, expires_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, input.userId, input.tokenHash, input.type, input.expiresAt],
    );
    return res.rows[0];
  }

  async findValid(
    db: DbClient,
    tokenHash: string,
    type: TokenType,
  ): Promise<AuthTokenRecord | null> {
    const res = await db.query<AuthTokenRecord>(
      `SELECT * FROM auth_tokens
       WHERE token_hash = $1 AND type = $2 AND used_at IS NULL AND expires_at > NOW()`,
      [tokenHash, type],
    );
    return res.rows[0] ?? null;
  }

  async markUsed(db: DbClient, id: string): Promise<void> {
    await db.query('UPDATE auth_tokens SET used_at = NOW() WHERE id = $1', [id]);
  }

  async revokeAllForUser(db: DbClient, userId: string, type: TokenType): Promise<void> {
    await db.query(
      'UPDATE auth_tokens SET used_at = NOW() WHERE user_id = $1 AND type = $2 AND used_at IS NULL',
      [userId, type],
    );
  }
}
