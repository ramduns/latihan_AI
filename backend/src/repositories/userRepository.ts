import crypto from 'node:crypto';
import type { DbClient, SocialLinks, ThemeMode, UserRecord, UserStatus } from '../types/index.js';

export class UserRepository {
  async findById(db: DbClient, id: string): Promise<UserRecord | null> {
    const res = await db.query<UserRecord>('SELECT * FROM users WHERE id = $1', [id]);
    return res.rows[0] ?? null;
  }

  async findByEmail(db: DbClient, email: string): Promise<UserRecord | null> {
    const res = await db.query<UserRecord>('SELECT * FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);
    return res.rows[0] ?? null;
  }

  async findByUsername(db: DbClient, username: string): Promise<UserRecord | null> {
    const res = await db.query<UserRecord>('SELECT * FROM users WHERE username = $1', [
      username.toLowerCase(),
    ]);
    return res.rows[0] ?? null;
  }

  async create(
    db: DbClient,
    input: {
      email: string;
      passwordHash: string | null;
      fullName: string;
      username?: string | null;
      emailVerified?: boolean;
    },
  ): Promise<UserRecord> {
    const id = crypto.randomUUID();
    const res = await db.query<UserRecord>(
      `INSERT INTO users (id, email, password_hash, full_name, username, display_name, email_verified)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        id,
        input.email.toLowerCase(),
        input.passwordHash,
        input.fullName,
        input.username ? input.username.toLowerCase() : null,
        input.fullName.slice(0, 80),
        input.emailVerified ?? false,
      ],
    );
    return res.rows[0];
  }

  async markEmailVerified(db: DbClient, userId: string): Promise<void> {
    await db.query(
      'UPDATE users SET email_verified = TRUE, updated_at = NOW() WHERE id = $1',
      [userId],
    );
  }

  async updatePassword(db: DbClient, userId: string, passwordHash: string): Promise<void> {
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [passwordHash, userId],
    );
  }

  async updateProfile(
    db: DbClient,
    userId: string,
    input: {
      username?: string;
      displayName?: string;
      headline?: string | null;
      bio?: string | null;
      socialLinks?: SocialLinks;
      theme?: ThemeMode;
    },
  ): Promise<UserRecord | null> {
    const current = await this.findById(db, userId);
    if (!current) return null;

    const res = await db.query<UserRecord>(
      `UPDATE users
       SET username = $1,
           display_name = $2,
           headline = $3,
           bio = $4,
           social_links = $5,
           theme = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [
        input.username !== undefined ? input.username.toLowerCase() : current.username,
        input.displayName !== undefined ? input.displayName : current.display_name,
        input.headline !== undefined ? input.headline : current.headline,
        input.bio !== undefined ? input.bio : current.bio,
        JSON.stringify(input.socialLinks !== undefined ? input.socialLinks : current.social_links),
        input.theme !== undefined ? input.theme : current.theme,
        userId,
      ],
    );
    return res.rows[0] ?? null;
  }

  async updateAvatar(db: DbClient, userId: string, avatarUrl: string): Promise<UserRecord | null> {
    const res = await db.query<UserRecord>(
      'UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [avatarUrl, userId],
    );
    return res.rows[0] ?? null;
  }

  async adjustStorageUsed(db: DbClient, userId: string, deltaBytes: number): Promise<number> {
    const res = await db.query<{ storage_used_bytes: number }>(
      `UPDATE users
       SET storage_used_bytes = GREATEST(0, storage_used_bytes + $1),
           updated_at = NOW()
       WHERE id = $2
       RETURNING storage_used_bytes`,
      [deltaBytes, userId],
    );
    return Number(res.rows[0]?.storage_used_bytes ?? 0);
  }

  async listUsers(db: DbClient, limit = 50, offset = 0): Promise<UserRecord[]> {
    const res = await db.query<UserRecord>(
      'SELECT * FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset],
    );
    return res.rows;
  }

  async updateStatus(db: DbClient, userId: string, status: UserStatus): Promise<UserRecord | null> {
    const res = await db.query<UserRecord>(
      'UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, userId],
    );
    return res.rows[0] ?? null;
  }
}
