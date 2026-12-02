import crypto from 'node:crypto';
import type { AnalyticsEventType, DbClient } from '../types/index.js';

export interface TopItemStat {
  portfolioItemId: string;
  title: string;
  slug: string;
  views: number;
}

export class AnalyticsRepository {
  async recordIfUniqueToday(
    db: DbClient,
    input: {
      creatorUserId: string;
      portfolioItemId?: string | null;
      eventType: AnalyticsEventType;
      visitorHash: string;
    },
  ): Promise<boolean> {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);

    const existing = await db.query<{ id: string }>(
      `SELECT id FROM analytics_events
       WHERE creator_user_id = $1
         AND event_type = $2
         AND visitor_hash = $3
         AND created_at >= $4
         AND ($5::uuid IS NULL AND portfolio_item_id IS NULL OR portfolio_item_id = $5)
       LIMIT 1`,
      [
        input.creatorUserId,
        input.eventType,
        input.visitorHash,
        since,
        input.portfolioItemId ?? null,
      ],
    );

    if (existing.rows.length > 0) {
      return false;
    }

    await db.query(
      `INSERT INTO analytics_events (id, creator_user_id, portfolio_item_id, event_type, visitor_hash)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        crypto.randomUUID(),
        input.creatorUserId,
        input.portfolioItemId ?? null,
        input.eventType,
        input.visitorHash,
      ],
    );
    return true;
  }

  async getSummary(
    db: DbClient,
    creatorUserId: string,
    days = 30,
  ): Promise<{ totalViews: number; viewsLastPeriod: number; topItems: TopItemStat[] }> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const totalRes = await db.query<{ count: string | number }>(
      `SELECT COUNT(*)::int AS count FROM analytics_events
       WHERE creator_user_id = $1 AND event_type IN ('profile_view', 'item_view')`,
      [creatorUserId],
    );

    const periodRes = await db.query<{ count: string | number }>(
      `SELECT COUNT(*)::int AS count FROM analytics_events
       WHERE creator_user_id = $1
         AND event_type IN ('profile_view', 'item_view')
         AND created_at >= $2`,
      [creatorUserId, since],
    );

    const topRes = await db.query<{
      portfolio_item_id: string;
      title: string;
      slug: string;
      views: string | number;
    }>(
      `SELECT ae.portfolio_item_id, pi.title, pi.slug, COUNT(*)::int AS views
       FROM analytics_events ae
       JOIN portfolio_items pi ON pi.id = ae.portfolio_item_id
       WHERE ae.creator_user_id = $1
         AND ae.event_type = 'item_view'
         AND ae.created_at >= $2
       GROUP BY ae.portfolio_item_id, pi.title, pi.slug
       ORDER BY views DESC
       LIMIT 5`,
      [creatorUserId, since],
    );

    return {
      totalViews: Number(totalRes.rows[0]?.count ?? 0),
      viewsLastPeriod: Number(periodRes.rows[0]?.count ?? 0),
      topItems: topRes.rows.map((r) => ({
        portfolioItemId: r.portfolio_item_id,
        title: r.title,
        slug: r.slug,
        views: Number(r.views),
      })),
    };
  }
}
