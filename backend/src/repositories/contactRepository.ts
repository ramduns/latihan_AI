import crypto from 'node:crypto';
import type { ContactMessageRecord, DbClient } from '../types/index.js';

export class ContactRepository {
  async create(
    db: DbClient,
    input: {
      recipientUserId: string;
      senderName: string;
      senderEmail: string;
      subject: string;
      message: string;
    },
  ): Promise<ContactMessageRecord> {
    const id = crypto.randomUUID();
    const res = await db.query<ContactMessageRecord>(
      `INSERT INTO contact_messages (id, recipient_user_id, sender_name, sender_email, subject, message)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        id,
        input.recipientUserId,
        input.senderName,
        input.senderEmail,
        input.subject,
        input.message,
      ],
    );
    return res.rows[0];
  }

  async listByRecipient(
    db: DbClient,
    recipientUserId: string,
    limit = 50,
    offset = 0,
  ): Promise<ContactMessageRecord[]> {
    const res = await db.query<ContactMessageRecord>(
      `SELECT * FROM contact_messages
       WHERE recipient_user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [recipientUserId, limit, offset],
    );
    return res.rows;
  }

  async markAsRead(
    db: DbClient,
    id: string,
    recipientUserId: string,
  ): Promise<ContactMessageRecord | null> {
    const res = await db.query<ContactMessageRecord>(
      `UPDATE contact_messages
       SET is_read = TRUE
       WHERE id = $1 AND recipient_user_id = $2
       RETURNING *`,
      [id, recipientUserId],
    );
    return res.rows[0] ?? null;
  }

  async countUnread(db: DbClient, recipientUserId: string): Promise<number> {
    const res = await db.query<{ count: string | number }>(
      `SELECT COUNT(*)::int AS count FROM contact_messages
       WHERE recipient_user_id = $1 AND is_read = FALSE`,
      [recipientUserId],
    );
    return Number(res.rows[0]?.count ?? 0);
  }
}
