import crypto from 'node:crypto';
import type {
  DbClient,
  ItemStatus,
  MediaAssetRecord,
  MediaType,
  PortfolioItemRecord,
} from '../types/index.js';

export class PortfolioRepository {
  async hydrateItems(db: DbClient, items: PortfolioItemRecord[]): Promise<PortfolioItemRecord[]> {
    if (items.length === 0) return [];
    const itemIds = items.map((i) => i.id);

    const [tagsRes, mediaRes] = await Promise.all([
      db.query<{ portfolio_item_id: string; name: string }>(
        `SELECT pit.portfolio_item_id, t.name
         FROM portfolio_item_tags pit
         JOIN tags t ON t.id = pit.tag_id
         WHERE pit.portfolio_item_id = ANY($1::uuid[])
         ORDER BY t.name ASC`,
        [itemIds],
      ),
      db.query<MediaAssetRecord>(
        `SELECT * FROM media_assets
         WHERE portfolio_item_id = ANY($1::uuid[])
         ORDER BY is_primary DESC, display_order ASC, created_at ASC`,
        [itemIds],
      ),
    ]);

    const tagsByItem = new Map<string, string[]>();
    for (const row of tagsRes.rows) {
      const list = tagsByItem.get(row.portfolio_item_id) ?? [];
      list.push(row.name);
      tagsByItem.set(row.portfolio_item_id, list);
    }

    const mediaByItem = new Map<string, MediaAssetRecord[]>();
    for (const row of mediaRes.rows) {
      const list = mediaByItem.get(row.portfolio_item_id) ?? [];
      list.push(row);
      mediaByItem.set(row.portfolio_item_id, list);
    }

    return items.map((item) => ({
      ...item,
      tags: tagsByItem.get(item.id) ?? [],
      media: mediaByItem.get(item.id) ?? [],
    }));
  }

  async findById(db: DbClient, id: string): Promise<PortfolioItemRecord | null> {
    const res = await db.query<PortfolioItemRecord>(
      'SELECT * FROM portfolio_items WHERE id = $1',
      [id],
    );
    if (!res.rows[0]) return null;
    const [hydrated] = await this.hydrateItems(db, [res.rows[0]]);
    return hydrated;
  }

  async findPublishedByUserAndSlug(
    db: DbClient,
    userId: string,
    slug: string,
  ): Promise<PortfolioItemRecord | null> {
    const res = await db.query<PortfolioItemRecord>(
      `SELECT * FROM portfolio_items
       WHERE user_id = $1 AND slug = $2 AND status = 'published'`,
      [userId, slug],
    );
    if (!res.rows[0]) return null;
    const [hydrated] = await this.hydrateItems(db, [res.rows[0]]);
    return hydrated;
  }

  async listByOwner(
    db: DbClient,
    userId: string,
    filters: { status?: ItemStatus; q?: string; limit?: number; offset?: number } = {},
  ): Promise<PortfolioItemRecord[]> {
    const conditions: string[] = ['user_id = $1'];
    const params: unknown[] = [userId];

    if (filters.status) {
      params.push(filters.status);
      conditions.push(`status = $${params.length}`);
    }

    if (filters.q && filters.q.trim()) {
      params.push(`%${filters.q.trim().toLowerCase()}%`);
      conditions.push(`LOWER(title) LIKE $${params.length}`);
    }

    params.push(filters.limit ?? 50);
    const limitIdx = params.length;
    params.push(filters.offset ?? 0);
    const offsetIdx = params.length;

    const res = await db.query<PortfolioItemRecord>(
      `SELECT * FROM portfolio_items
       WHERE ${conditions.join(' AND ')}
       ORDER BY display_order ASC, created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params,
    );

    return this.hydrateItems(db, res.rows);
  }

  async listPublishedByCreator(
    db: DbClient,
    userId: string,
    filters: { category?: string; tag?: string; q?: string } = {},
  ): Promise<PortfolioItemRecord[]> {
    const conditions: string[] = ['pi.user_id = $1', "pi.status = 'published'"];
    const params: unknown[] = [userId];

    if (filters.category && filters.category.trim()) {
      params.push(filters.category.trim());
      conditions.push(`LOWER(pi.category) = LOWER($${params.length})`);
    }

    if (filters.q && filters.q.trim()) {
      params.push(`%${filters.q.trim().toLowerCase()}%`);
      conditions.push(`LOWER(pi.title) LIKE $${params.length}`);
    }

    let joinClause = '';
    if (filters.tag && filters.tag.trim()) {
      params.push(filters.tag.trim().toLowerCase());
      joinClause = `
        JOIN portfolio_item_tags pit ON pit.portfolio_item_id = pi.id
        JOIN tags t ON t.id = pit.tag_id AND LOWER(t.slug) = $${params.length}`;
    }

    const res = await db.query<PortfolioItemRecord>(
      `SELECT DISTINCT pi.* FROM portfolio_items pi
       ${joinClause}
       WHERE ${conditions.join(' AND ')}
       ORDER BY pi.display_order ASC, pi.published_at DESC`,
      params,
    );

    return this.hydrateItems(db, res.rows);
  }

  async slugExists(
    db: DbClient,
    userId: string,
    slug: string,
    excludeItemId?: string,
  ): Promise<boolean> {
    const res = excludeItemId
      ? await db.query<{ id: string }>(
          'SELECT id FROM portfolio_items WHERE user_id = $1 AND slug = $2 AND id <> $3 LIMIT 1',
          [userId, slug, excludeItemId],
        )
      : await db.query<{ id: string }>(
          'SELECT id FROM portfolio_items WHERE user_id = $1 AND slug = $2 LIMIT 1',
          [userId, slug],
        );
    return res.rows.length > 0;
  }

  async getNextDisplayOrder(db: DbClient, userId: string): Promise<number> {
    const res = await db.query<{ max_order: number | null }>(
      'SELECT MAX(display_order)::int AS max_order FROM portfolio_items WHERE user_id = $1',
      [userId],
    );
    return (res.rows[0]?.max_order ?? -1) + 1;
  }

  async create(
    db: DbClient,
    input: {
      userId: string;
      title: string;
      slug: string;
      summary: string | null;
      description: string;
      category: string;
      projectUrl: string | null;
      status: ItemStatus;
      displayOrder: number;
    },
  ): Promise<PortfolioItemRecord> {
    const id = crypto.randomUUID();
    const publishedAt = input.status === 'published' ? new Date() : null;
    const res = await db.query<PortfolioItemRecord>(
      `INSERT INTO portfolio_items
         (id, user_id, title, slug, summary, description, category, project_url, status, display_order, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        id,
        input.userId,
        input.title,
        input.slug,
        input.summary,
        input.description,
        input.category,
        input.projectUrl,
        input.status,
        input.displayOrder,
        publishedAt,
      ],
    );
    return res.rows[0];
  }

  async update(
    db: DbClient,
    id: string,
    userId: string,
    patch: {
      title?: string;
      slug?: string;
      summary?: string | null;
      description?: string;
      category?: string;
      projectUrl?: string | null;
      status?: ItemStatus;
    },
  ): Promise<PortfolioItemRecord | null> {
    const current = await this.findById(db, id);
    if (!current || current.user_id !== userId) return null;

    const nextStatus = patch.status ?? current.status;
    const publishedAt =
      nextStatus === 'published' && !current.published_at ? new Date() : current.published_at;

    const res = await db.query<PortfolioItemRecord>(
      `UPDATE portfolio_items
       SET title = $1,
           slug = $2,
           summary = $3,
           description = $4,
           category = $5,
           project_url = $6,
           status = $7,
           published_at = $8,
           updated_at = NOW()
       WHERE id = $9 AND user_id = $10
       RETURNING *`,
      [
        patch.title ?? current.title,
        patch.slug ?? current.slug,
        patch.summary !== undefined ? patch.summary : current.summary,
        patch.description ?? current.description,
        patch.category ?? current.category,
        patch.projectUrl !== undefined ? patch.projectUrl : current.project_url,
        nextStatus,
        publishedAt,
        id,
        userId,
      ],
    );
    return res.rows[0] ?? null;
  }

  async adminUnpublish(db: DbClient, id: string): Promise<PortfolioItemRecord | null> {
    const res = await db.query<PortfolioItemRecord>(
      `UPDATE portfolio_items SET status = 'draft', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id],
    );
    return res.rows[0] ?? null;
  }

  async delete(db: DbClient, id: string, userId: string): Promise<boolean> {
    const res = await db.query(
      'DELETE FROM portfolio_items WHERE id = $1 AND user_id = $2',
      [id, userId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async reorder(db: DbClient, userId: string, orderedIds: string[]): Promise<void> {
    for (let idx = 0; idx < orderedIds.length; idx += 1) {
      await db.query(
        'UPDATE portfolio_items SET display_order = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
        [idx, orderedIds[idx], userId],
      );
    }
  }

  async syncTags(db: DbClient, portfolioItemId: string, tagNames: string[]): Promise<void> {
    await db.query('DELETE FROM portfolio_item_tags WHERE portfolio_item_id = $1', [
      portfolioItemId,
    ]);

    const normalized = Array.from(
      new Set(tagNames.map((t) => t.trim()).filter((t) => t.length >= 2 && t.length <= 30)),
    ).slice(0, 10);

    for (const name of normalized) {
      // Slug tag deterministik (slugify() memakai fallback acak untuk teks < 3 karakter).
      const tagSlug =
        name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 35) || crypto.createHash('sha1').update(name.toLowerCase()).digest('hex').slice(0, 12);
      const tagId = await this.findOrCreateTag(db, name, tagSlug);

      await db.query(
        'INSERT INTO portfolio_item_tags (portfolio_item_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [portfolioItemId, tagId],
      );
    }
  }

  private async findOrCreateTag(db: DbClient, name: string, slug: string): Promise<string> {
    const find = () =>
      db.query<{ id: string }>('SELECT id FROM tags WHERE slug = $1 OR LOWER(name) = LOWER($2) LIMIT 1', [
        slug,
        name,
      ]);
    const existing = (await find()).rows[0]?.id;
    if (existing) return existing;
    await db.query('INSERT INTO tags (id, name, slug) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [
      crypto.randomUUID(),
      name,
      slug,
    ]);
    return (await find()).rows[0].id;
  }

  async countMediaByItem(db: DbClient, portfolioItemId: string): Promise<number> {
    const res = await db.query<{ count: string | number }>(
      'SELECT COUNT(*)::int AS count FROM media_assets WHERE portfolio_item_id = $1',
      [portfolioItemId],
    );
    return Number(res.rows[0]?.count ?? 0);
  }

  async listMediaByItem(db: DbClient, portfolioItemId: string): Promise<MediaAssetRecord[]> {
    const res = await db.query<MediaAssetRecord>(
      'SELECT * FROM media_assets WHERE portfolio_item_id = $1 ORDER BY is_primary DESC, display_order ASC',
      [portfolioItemId],
    );
    return res.rows;
  }

  async findMediaById(db: DbClient, mediaId: string): Promise<MediaAssetRecord | null> {
    const res = await db.query<MediaAssetRecord>('SELECT * FROM media_assets WHERE id = $1', [
      mediaId,
    ]);
    return res.rows[0] ?? null;
  }

  async addMediaAsset(
    db: DbClient,
    input: {
      portfolioItemId: string;
      userId: string;
      mediaType: MediaType;
      isPrimary: boolean;
      storageKey: string;
      url: string;
      mimeType: string;
      sizeBytes: number;
      displayOrder: number;
    },
  ): Promise<MediaAssetRecord> {
    if (input.isPrimary) {
      await db.query(
        'UPDATE media_assets SET is_primary = FALSE WHERE portfolio_item_id = $1',
        [input.portfolioItemId],
      );
    }

    const id = crypto.randomUUID();
    const res = await db.query<MediaAssetRecord>(
      `INSERT INTO media_assets
         (id, portfolio_item_id, user_id, media_type, is_primary, storage_key, url, mime_type, size_bytes, display_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        id,
        input.portfolioItemId,
        input.userId,
        input.mediaType,
        input.isPrimary,
        input.storageKey,
        input.url,
        input.mimeType,
        input.sizeBytes,
        input.displayOrder,
      ],
    );
    return res.rows[0];
  }

  async deleteMediaAsset(db: DbClient, mediaId: string, userId: string): Promise<boolean> {
    const res = await db.query('DELETE FROM media_assets WHERE id = $1 AND user_id = $2', [
      mediaId,
      userId,
    ]);
    return (res.rowCount ?? 0) > 0;
  }
}
