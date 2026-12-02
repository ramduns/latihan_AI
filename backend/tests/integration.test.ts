import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newDb } from 'pg-mem';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { AppConfig } from '../src/config/env.js';
import { RateLimiterStore } from '../src/middleware/rateLimit.js';
import { ConsoleEmailProvider } from '../src/services/email.js';
import type { StorageProvider, StoredFile } from '../src/services/storage.js';
import type { DbClient, DbPool, DbQueryResult, QueryResultRow } from '../src/types/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class MemoryStorageProvider implements StorageProvider {
  public readonly files = new Map<string, Buffer>();

  async save(buffer: Buffer, folder: string, extension: string): Promise<StoredFile> {
    const key = `${folder}/${Math.random().toString(36).slice(2)}.${extension}`;
    this.files.set(key, buffer);
    return { storageKey: key, url: `http://localhost:4000/uploads/${key}` };
  }

  async delete(storageKey: string): Promise<void> {
    this.files.delete(storageKey);
  }
}

async function createTestPool(): Promise<DbPool> {
  const mem = newDb();
  const { Pool } = mem.adapters.createPg();
  const pgPool = new Pool();

  const schemaSql = await fs.readFile(
    path.resolve(__dirname, '../migrations/001_initial_schema.up.sql'),
    'utf-8',
  );
  await pgPool.query(schemaSql);

  return {
    async query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      params?: unknown[],
    ): Promise<DbQueryResult<T>> {
      const res = await pgPool.query(text, params);
      return { rows: res.rows as T[], rowCount: res.rowCount };
    },
    async withTransaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T> {
      const client = await pgPool.connect();
      try {
        await client.query('BEGIN');
        const wrapped: DbClient = {
          query: async <R extends QueryResultRow = QueryResultRow>(
            text: string,
            params?: unknown[],
          ) => {
            const res = await client.query(text, params);
            return { rows: res.rows as R[], rowCount: res.rowCount };
          },
        };
        const out = await fn(wrapped);
        await client.query('COMMIT');
        return out;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async close(): Promise<void> {
      await pgPool.end();
    },
  };
}

const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe('Portfolio CMS API Integration Tests (AC-01 s.d. AC-11)', () => {
  let db: DbPool;
  let emailProvider: ConsoleEmailProvider;
  let storage: MemoryStorageProvider;
  let rateLimiter: RateLimiterStore;
  let app: ReturnType<typeof createApp>;

  const testConfig: AppConfig = {
    port: 4000,
    nodeEnv: 'test',
    appUrl: 'http://localhost:5173',
    apiUrl: 'http://localhost:4000',
    databaseUrl: 'postgres://mem',
    jwtAccessSecret: 'test-access-secret-minimum-32-characters',
    jwtRefreshSecret: 'test-refresh-secret-minimum-32-characters',
    analyticsSalt: 'test-salt',
    uploadDir: './uploads',
  };

  beforeAll(async () => {
    db = await createTestPool();
    emailProvider = new ConsoleEmailProvider();
    storage = new MemoryStorageProvider();
    rateLimiter = new RateLimiterStore();
    app = createApp({ db, config: testConfig, storage, emailProvider, rateLimiter });
  });

  async function registerAndVerify(email: string, fullName: string): Promise<string> {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      full_name: fullName,
      email,
      password: 'Password123',
      confirm_password: 'Password123',
    });
    expect(regRes.status).toBe(201);

    const lastEmail = emailProvider.sent[emailProvider.sent.length - 1];
    const tokenMatch = lastEmail.text.match(/token=([a-f0-9]+)/);
    expect(tokenMatch).not.toBeNull();

    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: tokenMatch![1] });
    expect(verifyRes.status).toBe(200);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);
    return loginRes.body.access_token as string;
  }

  it('covers Auth, Profile, Portfolio CRUD, Media Upload, Ownership, Public Gallery, Reorder, Contact & Analytics', async () => {
    // 1. Register & Verify Creator 1 (AC-01, AC-02)
    const token1 = await registerAndVerify('alice@example.com', 'Alice Designer');
    const token2 = await registerAndVerify('bob@example.com', 'Bob Developer');

    // 2. Profile & Reserved Username check (AC-05)
    const reservedRes = await request(app)
      .patch('/api/v1/profile/me')
      .set('Authorization', `Bearer ${token1}`)
      .send({ username: 'admin' });
    expect(reservedRes.status).toBe(400);

    const profileRes = await request(app)
      .patch('/api/v1/profile/me')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        username: 'alice',
        display_name: 'Alice Studio',
        headline: 'UI/UX Designer',
        theme: 'dark',
      });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.theme).toBe('dark');

    // 3. Create Portfolio Item (Draft) & Reject publish without media (AC-03)
    const createRes = await request(app)
      .post('/api/v1/cms/items')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'Mobile Banking App',
        description: '<p>Studi kasus desain ulang aplikasi mobile banking.</p><script>alert(1)</script>',
        category: 'UI Design',
        tags: ['mobile', 'fintech'],
        status: 'draft',
      });
    expect(createRes.status).toBe(201);
    const item1Id = createRes.body.item.id as string;
    expect(createRes.body.item.description).not.toContain('<script>');

    const failPublish = await request(app)
      .patch(`/api/v1/cms/items/${item1Id}`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ status: 'published' });
    expect(failPublish.status).toBe(400);

    // 4. Reject spoofed SVG disguised as .jpg, accept real PNG
    const spoofedRes = await request(app)
      .post(`/api/v1/cms/items/${item1Id}/media`)
      .set('Authorization', `Bearer ${token1}`)
      .attach('file', Buffer.from('<svg><script>alert(1)</script></svg>'), 'evil.jpg');
    expect(spoofedRes.status).toBe(400);

    const uploadRes = await request(app)
      .post(`/api/v1/cms/items/${item1Id}/media`)
      .set('Authorization', `Bearer ${token1}`)
      .attach('file', PNG_BUFFER, 'cover.png');
    expect(uploadRes.status).toBe(201);

    // 5. Publish Item 1 & verify Ownership protection (Bob cannot access Alice's item)
    const publishRes = await request(app)
      .patch(`/api/v1/cms/items/${item1Id}`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ status: 'published' });
    expect(publishRes.status).toBe(200);

    const idorRes = await request(app)
      .patch(`/api/v1/cms/items/${item1Id}`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ title: 'Hacked Title' });
    expect(idorRes.status).toBe(403);

    // 6. Create Item 2 (Draft & Published) and Reorder (AC-08)
    const create2 = await request(app)
      .post('/api/v1/cms/items')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'E-Commerce Dashboard',
        description: '<p>Dashboard analitik untuk toko online modern.</p>',
        category: 'Web App',
        tags: ['dashboard'],
      });
    const item2Id = create2.body.item.id as string;
    await request(app)
      .post(`/api/v1/cms/items/${item2Id}/media`)
      .set('Authorization', `Bearer ${token1}`)
      .attach('file', PNG_BUFFER, 'dash.png');
    await request(app)
      .patch(`/api/v1/cms/items/${item2Id}`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ status: 'published' });

    // Regresi: tag pendek (< 3 karakter) harus tetap konsisten saat item disimpan berulang.
    for (let i = 0; i < 2; i++) {
      const shortTagRes = await request(app)
        .patch(`/api/v1/cms/items/${item2Id}`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ tags: ['qa', 'dashboard'] });
      expect(shortTagRes.status).toBe(200);
    }

    const reorderRes = await request(app)
      .put('/api/v1/cms/items/reorder')
      .set('Authorization', `Bearer ${token1}`)
      .send({ ordered_ids: [item2Id, item1Id] });
    expect(reorderRes.status).toBe(200);

    // 7. Public Gallery & Detail + Filter (AC-06, AC-07)
    const galleryRes = await request(app).get('/api/v1/public/creators/alice');
    expect(galleryRes.status).toBe(200);
    expect(galleryRes.body.items).toHaveLength(2);
    expect(galleryRes.body.items[0].id).toBe(item2Id);

    const filteredRes = await request(app).get('/api/v1/public/creators/alice?category=UI%20Design');
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.items).toHaveLength(1);
    expect(filteredRes.body.items[0].id).toBe(item1Id);

    const detailRes = await request(app).get(
      `/api/v1/public/creators/alice/items/${createRes.body.item.slug}`,
    );
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.seo.title).toContain('Mobile Banking App');

    // 8. Contact Form + Honeypot + Rate Limit (AC-09)
    for (let i = 0; i < 3; i += 1) {
      const contactOk = await request(app)
        .post('/api/v1/public/creators/alice/contact')
        .send({
          sender_name: 'Recruiter',
          sender_email: 'hr@company.com',
          subject: `Interview ${i}`,
          message: 'Kami tertarik dengan karya portfolio Anda.',
        });
      expect(contactOk.status).toBe(201);
    }

    const contactRateLimited = await request(app)
      .post('/api/v1/public/creators/alice/contact')
      .send({
        sender_name: 'Recruiter',
        sender_email: 'hr@company.com',
        subject: 'Too fast',
        message: 'Pesan keempat dalam waktu singkat.',
      });
    expect(contactRateLimited.status).toBe(429);

    rateLimiter.clear();
    const hpRes = await request(app)
      .post('/api/v1/public/creators/alice/contact')
      .send({
        sender_name: 'Bot',
        sender_email: 'bot@spam.com',
        subject: 'Spam',
        message: 'This is a spam message from a bot.',
        website_hp: 'http://spam.link',
      });
    expect(hpRes.status).toBe(400);

    // 9. Analytics Tracking & CMS Summary (AC-10)
    const track1 = await request(app)
      .post('/api/v1/public/analytics/track')
      .set('User-Agent', 'Mozilla/5.0')
      .send({ username: 'alice', item_slug: createRes.body.item.slug, event_type: 'item_view' });
    expect(track1.body.recorded).toBe(true);

    const trackDup = await request(app)
      .post('/api/v1/public/analytics/track')
      .set('User-Agent', 'Mozilla/5.0')
      .send({ username: 'alice', item_slug: createRes.body.item.slug, event_type: 'item_view' });
    expect(trackDup.body.recorded).toBe(false);

    const analyticsRes = await request(app)
      .get('/api/v1/cms/analytics')
      .set('Authorization', `Bearer ${token1}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.published_count).toBe(2);
    expect(analyticsRes.body.total_views).toBe(1);
    expect(analyticsRes.body.unread_messages).toBe(3);

    // 10. Delete Item cleans up media & storage quota (AC-04)
    const delRes = await request(app)
      .delete(`/api/v1/cms/items/${item1Id}`)
      .set('Authorization', `Bearer ${token1}`);
    expect(delRes.status).toBe(200);

    const meRes = await request(app)
      .get('/api/v1/profile/me')
      .set('Authorization', `Bearer ${token1}`);
    expect(meRes.body.storage_used_bytes).toBe(PNG_BUFFER.length);
  });
});
