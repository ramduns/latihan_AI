import crypto from 'node:crypto';
import type { DbClient } from '../types/index.js';

export interface AuditInput {
  actorUserId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}

export async function writeAuditLog(db: DbClient, input: AuditInput): Promise<void> {
  await db.query(
    `INSERT INTO audit_logs (id, actor_user_id, action, target_type, target_id, ip_address, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      crypto.randomUUID(),
      input.actorUserId ?? null,
      input.action,
      input.targetType ?? null,
      input.targetId ?? null,
      input.ipAddress ?? null,
      JSON.stringify(input.metadata ?? {}),
    ],
  );
}
