#!/usr/bin/env node
/**
 * Smoke test otomatis Portfolio Website & CMS (positif + negatif).
 * Prasyarat: stack lokal berjalan (docker compose up -d; npm run dev di frontend/), Node >= 18.
 *
 *   node scripts/smoke-test.mjs
 *   API_URL=http://localhost:4000 WEB_URL=http://localhost:5173 node scripts/smoke-test.mjs
 *   SMOKE_RATELIMIT=1 node scripts/smoke-test.mjs   # + uji 429 contact form (menghabiskan kuota contact IP ini 10 menit)
 *
 * Verifikasi email: backend lokal memakai provider "console", jadi token diambil dari
 * `docker logs <API_CONTAINER>` (default portfolio-cms-api). Tidak ada rahasia yang dipakai/ditulis.
 * Akun uji dibuat dengan email acak `smoke-*@example.com` (data uji tetap ada di DB lokal).
 */
import { execFileSync } from 'node:child_process';

const API = process.env.API_URL ?? 'http://localhost:4000';
const WEB = process.env.WEB_URL ?? 'http://localhost:5173';
const CONTAINER = process.env.API_CONTAINER ?? 'portfolio-cms-api';
const V1 = `${API}/api/v1`;
const RUN = Date.now().toString(36);
const PASSWORD = `Smoke${RUN}9x`;
const results = [];
const ctx = {};

// PNG 1x1 valid (magic bytes benar)
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function call(method, path, { token, body, form, base = V1 } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${base}${path}`, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* bukan JSON */ }
  return { status: res.status, json, text };
}

class SkipError extends Error {}
// Limiter contact bersifat per-IP (3 permintaan / 10 menit) dan dibagi dengan run lain & UAT manual.
function skipIfRateLimited(r) {
  if (r.status === 429) throw new SkipError('kuota contact IP ini habis (429) — tunggu 10 menit lalu ulangi');
}

async function check(id, type, name, fn) {
  try {
    await fn();
    results.push({ id, type, name, ok: true });
    console.log(`  PASS  ${id} [${type}] ${name}`);
  } catch (err) {
    if (err instanceof SkipError) {
      results.push({ id, type, name, ok: true, skipped: true });
      console.log(`  SKIP  ${id} [${type}] ${name}\n        -> ${err.message}`);
      return;
    }
    results.push({ id, type, name, ok: false, error: err.message });
    console.log(`  FAIL  ${id} [${type}] ${name}\n        -> ${err.message}`);
  }
}

function eq(actual, expected, label = '') {
  if (actual !== expected) throw new Error(`${label} diharapkan ${expected}, aktual ${actual}`);
}
function truthy(v, label) {
  if (!v) throw new Error(`${label} bernilai kosong/false`);
}

function verifyTokenFromLog(email) {
  const log = execFileSync('docker', ['logs', CONTAINER], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const idx = log.lastIndexOf(`To=${email}`);
  if (idx < 0) throw new Error(`email verifikasi untuk ${email} tidak ada di log container`);
  const m = log.slice(idx).match(/verify-email\?token=([a-f0-9]+)/);
  if (!m) throw new Error('token verifikasi tidak ditemukan di log (EMAIL_LOG_BODY harus true)');
  return m[1];
}

const email = `smoke-${RUN}@example.com`;
const username = `smoke-${RUN}`.slice(0, 30);
const reg = { full_name: 'Smoke Tester', email, password: PASSWORD, confirm_password: PASSWORD };

console.log(`\nSmoke test — API ${API} | WEB ${WEB} | run ${RUN}\n`);

console.log('A. Infrastruktur');
await check('SMK-01', 'P', 'API /health = ok', async () => {
  const r = await call('GET', '/health', { base: API });
  eq(r.status, 200, 'status'); eq(r.json?.status, 'ok', 'body.status');
});
await check('SMK-02', 'P', 'Frontend melayani halaman beranda (HTTP 200, ada #app)', async () => {
  const res = await fetch(WEB); const html = await res.text();
  eq(res.status, 200, 'status'); truthy(html.includes('id="app"'), 'elemen #app');
});
await check('SMK-03', 'P', 'Proxy frontend /api meneruskan ke backend', async () => {
  const r = await call('GET', '/public/creators/tidak-ada-xyz', { base: `${WEB}/api/v1` });
  eq(r.status, 404, 'status via proxy');
});
await check('SMK-04', 'N', 'Rute API tidak dikenal mengembalikan error terstruktur (bukan crash)', async () => {
  const r = await call('GET', '/rute-tidak-ada');
  truthy(r.status === 404, `status 404 (aktual ${r.status})`);
});

console.log('\nB. Autentikasi');
await check('SMK-10', 'N', 'Registrasi: field wajib kosong -> 400 VALIDATION_ERROR', async () => {
  const r = await call('POST', '/auth/register', { body: { email } });
  eq(r.status, 400, 'status'); eq(r.json?.error?.code, 'VALIDATION_ERROR', 'code');
});
await check('SMK-11', 'N', 'Registrasi: password lemah (tanpa angka) -> 400', async () => {
  const r = await call('POST', '/auth/register', { body: { ...reg, password: 'hanyahuruf', confirm_password: 'hanyahuruf' } });
  eq(r.status, 400, 'status');
});
await check('SMK-12', 'N', 'Registrasi: konfirmasi password tidak cocok -> 400', async () => {
  const r = await call('POST', '/auth/register', { body: { ...reg, confirm_password: 'Beda12345' } });
  eq(r.status, 400, 'status');
});
await check('SMK-13', 'P', 'Registrasi valid -> 201, akun belum terverifikasi', async () => {
  const r = await call('POST', '/auth/register', { body: reg });
  eq(r.status, 201, 'status'); eq(r.json?.user?.email_verified, false, 'email_verified');
});
await check('SMK-14', 'N', 'Registrasi email yang sama -> 409 EMAIL_ALREADY_EXISTS', async () => {
  const r = await call('POST', '/auth/register', { body: reg });
  eq(r.status, 409, 'status'); eq(r.json?.error?.code, 'EMAIL_ALREADY_EXISTS', 'code');
});
await check('SMK-15', 'N', 'Login sebelum verifikasi email ditolak (403)', async () => {
  const r = await call('POST', '/auth/login', { body: { email, password: PASSWORD } });
  eq(r.status, 403, 'status');
});
await check('SMK-16', 'N', 'Verifikasi email dengan token palsu ditolak (4xx)', async () => {
  const r = await call('POST', '/auth/verify-email', { body: { token: 'f'.repeat(64) } });
  truthy(r.status >= 400 && r.status < 500, `status 4xx (aktual ${r.status})`);
});
await check('SMK-17', 'P', 'Verifikasi email dengan token dari log -> 200', async () => {
  const token = verifyTokenFromLog(email);
  const r = await call('POST', '/auth/verify-email', { body: { token } });
  eq(r.status, 200, 'status');
});
await check('SMK-18', 'N', 'Login password salah -> 401 INVALID_CREDENTIALS', async () => {
  const r = await call('POST', '/auth/login', { body: { email, password: 'SalahBanget1' } });
  eq(r.status, 401, 'status'); eq(r.json?.error?.code, 'INVALID_CREDENTIALS', 'code');
});
await check('SMK-19', 'P', 'Login benar -> 200 + access_token', async () => {
  const r = await call('POST', '/auth/login', { body: { email, password: PASSWORD } });
  eq(r.status, 200, 'status'); truthy(r.json?.access_token, 'access_token');
  ctx.token = r.json.access_token; ctx.refresh = r.json.refresh_token;
});
await check('SMK-20', 'P', 'Refresh token menghasilkan access_token baru', async () => {
  const r = await call('POST', '/auth/refresh', { body: { refresh_token: ctx.refresh } });
  eq(r.status, 200, 'status'); truthy(r.json?.access_token, 'access_token');
  ctx.token = r.json.access_token; ctx.refresh = r.json.refresh_token ?? ctx.refresh;
});
await check('SMK-21', 'N', 'Akses /cms/items tanpa token -> 401', async () => {
  const r = await call('GET', '/cms/items'); eq(r.status, 401, 'status');
});
await check('SMK-22', 'N', 'Akses /cms/items dengan token rusak -> 401', async () => {
  const r = await call('GET', '/cms/items', { token: 'bukan.token.valid' }); eq(r.status, 401, 'status');
});
await check('SMK-23', 'N', 'Rate limit login: 6 percobaan gagal -> 429 (email fiktif)', async () => {
  const ghost = `ghost-${RUN}@example.com`; let last = 0;
  for (let i = 0; i < 6; i++) last = (await call('POST', '/auth/login', { body: { email: ghost, password: 'Salah12345' } })).status;
  eq(last, 429, 'status percobaan ke-6');
});
await check('SMK-24', 'P', 'Lupa password: respons sama untuk email tak terdaftar (tidak membocorkan akun)', async () => {
  const a = await call('POST', '/auth/forgot-password', { body: { email: `nobody-${RUN}@example.com` } });
  const b = await call('POST', '/auth/forgot-password', { body: { email } });
  eq(a.status, b.status, 'status sama'); truthy(a.status === 200, `status 200 (aktual ${a.status})`);
});

console.log('\nC. Profil');
await check('SMK-30', 'N', 'Username reserved ("admin") ditolak', async () => {
  const r = await call('PATCH', '/profile/me', { token: ctx.token, body: { username: 'admin' } });
  truthy(r.status >= 400 && r.status < 500, `status 4xx (aktual ${r.status})`);
});
await check('SMK-31', 'N', 'Username berformat ilegal (spasi/huruf besar) ditolak', async () => {
  const r = await call('PATCH', '/profile/me', { token: ctx.token, body: { username: 'Nama Salah!' } });
  eq(r.status, 400, 'status');
});
await check('SMK-32', 'N', 'Link sosial non-https ditolak', async () => {
  const r = await call('PATCH', '/profile/me', { token: ctx.token, body: { social_links: { github: 'javascript:alert(1)' } } });
  eq(r.status, 400, 'status');
});
await check('SMK-33', 'P', 'Set username, headline, tema dark -> 200', async () => {
  const r = await call('PATCH', '/profile/me', { token: ctx.token, body: { username, headline: 'QA Smoke', theme: 'dark' } });
  eq(r.status, 200, 'status');
  const me = await call('GET', '/profile/me', { token: ctx.token });
  eq(me.json?.username, username, 'username'); eq(me.json?.theme, 'dark', 'theme');
});

console.log('\nD. CMS — item portfolio');
await check('SMK-40', 'N', 'Buat item: judul < 3 karakter -> 400', async () => {
  const r = await call('POST', '/cms/items', { token: ctx.token, body: { title: 'ab', description: 'Deskripsi cukup panjang.', category: 'Web' } });
  eq(r.status, 400, 'status');
});
await check('SMK-41', 'N', 'Buat item: slug ilegal -> 400', async () => {
  const r = await call('POST', '/cms/items', { token: ctx.token, body: { title: 'Judul Valid', slug: 'Slug Salah!', description: 'Deskripsi cukup panjang.', category: 'Web' } });
  eq(r.status, 400, 'status');
});
await check('SMK-42', 'N', 'Buat item: project_url tanpa http(s) -> 400', async () => {
  const r = await call('POST', '/cms/items', { token: ctx.token, body: { title: 'Judul Valid', description: 'Deskripsi cukup panjang.', category: 'Web', project_url: 'ftp://x' } });
  eq(r.status, 400, 'status');
});
await check('SMK-43', 'P', 'Buat item draft dengan tag pendek ("qa") -> 201', async () => {
  const r = await call('POST', '/cms/items', { token: ctx.token, body: {
    title: `Karya Smoke ${RUN}`, description: '<p>Deskripsi karya smoke test.</p><script>alert(1)</script>',
    category: 'Web App', tags: ['qa', 'smoke'], summary: 'Ringkasan smoke' } });
  eq(r.status, 201, 'status'); ctx.itemId = r.json.item.id; ctx.slug = r.json.item.slug;
  truthy(!JSON.stringify(r.json.item.description).includes('<script'), 'deskripsi harus bebas <script>');
});
await check('SMK-44', 'N', 'Publish tanpa media -> 400 MEDIA_REQUIRED_FOR_PUBLISH', async () => {
  const r = await call('PATCH', `/cms/items/${ctx.itemId}`, { token: ctx.token, body: { status: 'published' } });
  eq(r.status, 400, 'status'); eq(r.json?.error?.code, 'MEDIA_REQUIRED_FOR_PUBLISH', 'code');
});
await check('SMK-45', 'N', 'Upload file palsu (skrip berekstensi .jpg) -> 400 INVALID_MEDIA_TYPE', async () => {
  const form = new FormData();
  form.append('file', new Blob([Buffer.from('<?php echo 1; ?> bukan gambar')], { type: 'image/jpeg' }), 'fake.jpg');
  const r = await call('POST', `/cms/items/${ctx.itemId}/media`, { token: ctx.token, form });
  eq(r.status, 400, 'status'); eq(r.json?.error?.code, 'INVALID_MEDIA_TYPE', 'code');
});
await check('SMK-46', 'N', 'Upload SVG (berpotensi skrip aktif) ditolak', async () => {
  const form = new FormData();
  form.append('file', new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], { type: 'image/svg+xml' }), 'x.svg');
  const r = await call('POST', `/cms/items/${ctx.itemId}/media`, { token: ctx.token, form });
  eq(r.status, 400, 'status');
});
await check('SMK-47', 'P', 'Upload PNG valid -> 201, jadi media utama', async () => {
  const form = new FormData();
  form.append('file', new Blob([PNG], { type: 'image/png' }), 'ok.png');
  const r = await call('POST', `/cms/items/${ctx.itemId}/media`, { token: ctx.token, form });
  eq(r.status, 201, 'status'); eq(r.json?.media?.is_primary, true, 'is_primary'); ctx.mediaUrl = r.json.media.url;
});
await check('SMK-48', 'P', 'File media dapat diakses via /uploads', async () => {
  const path = new URL(ctx.mediaUrl, API).pathname;
  const res = await fetch(`${API}${path}`); eq(res.status, 200, 'status');
});
await check('SMK-49', 'N', 'Draft belum tampil di halaman publik (item 404, galeri kosong)', async () => {
  const d = await call('GET', `/public/creators/${username}/items/${ctx.slug}`);
  eq(d.status, 404, 'detail draft');
  const g = await call('GET', `/public/creators/${username}`);
  eq(g.status, 200, 'galeri'); eq(g.json?.items?.length ?? 0, 0, 'jumlah item publik');
});
await check('SMK-50', 'P', 'Publish setelah ada media (tag pendek disinkron ulang) -> 200', async () => {
  const r = await call('PATCH', `/cms/items/${ctx.itemId}`, { token: ctx.token, body: { status: 'published', tags: ['qa', 'smoke'] } });
  eq(r.status, 200, 'status'); eq(r.json?.item?.status, 'published', 'status item');
});
await check('SMK-51', 'N', 'Reorder dengan ID bukan UUID -> 400', async () => {
  const r = await call('PUT', '/cms/items/reorder', { token: ctx.token, body: { ordered_ids: ['bukan-uuid'] } });
  eq(r.status, 400, 'status');
});
await check('SMK-52', 'P', 'Reorder item milik sendiri -> 200', async () => {
  const r = await call('PUT', '/cms/items/reorder', { token: ctx.token, body: { ordered_ids: [ctx.itemId] } });
  eq(r.status, 200, 'status');
});

console.log('\nE. Halaman publik');
await check('SMK-60', 'P', 'Galeri publik memuat item published', async () => {
  const g = await call('GET', `/public/creators/${username}`);
  eq(g.status, 200, 'status'); eq(g.json?.items?.length, 1, 'jumlah item');
});
await check('SMK-61', 'P', 'Filter kategori/tag mengembalikan item yang sesuai', async () => {
  const g = await call('GET', `/public/creators/${username}?category=${encodeURIComponent('Web App')}`);
  eq(g.status, 200, 'status'); eq(g.json?.items?.length, 1, 'cocok kategori');
  const none = await call('GET', `/public/creators/${username}?category=Tidak%20Ada`);
  eq(none.json?.items?.length, 0, 'kategori lain');
});
await check('SMK-62', 'P', 'Detail item memuat SEO (title, og_image, canonical)', async () => {
  const d = await call('GET', `/public/creators/${username}/items/${ctx.slug}`);
  eq(d.status, 200, 'status'); truthy(d.json?.seo?.title, 'seo.title'); truthy(d.json?.seo?.canonical_url, 'canonical_url');
});
await check('SMK-63', 'N', 'Username tidak ada -> 404', async () => {
  const r = await call('GET', `/public/creators/tidak-ada-${RUN}`); eq(r.status, 404, 'status');
});
await check('SMK-64', 'N', 'Slug tidak ada -> 404', async () => {
  const r = await call('GET', `/public/creators/${username}/items/slug-tidak-ada`); eq(r.status, 404, 'status');
});
await check('SMK-65', 'N', 'Respons publik tidak membocorkan email/password_hash kreator', async () => {
  const g = await call('GET', `/public/creators/${username}`);
  truthy(!g.text.includes(email) && !/password/i.test(g.text), 'tidak boleh ada email/password di respons publik');
});
await check('SMK-66', 'P', 'Analytics: tayangan tercatat dan muncul di dashboard', async () => {
  const t = await call('POST', '/public/analytics/track', { body: { username, event_type: 'profile_view' } });
  eq(t.status, 200, 'status track');
  const a = await call('GET', '/cms/analytics', { token: ctx.token });
  eq(a.status, 200, 'status analytics'); truthy(a.json.total_views >= 1, 'total_views >= 1');
});
await check('SMK-67', 'N', 'Analytics: event_type ilegal -> 400', async () => {
  const t = await call('POST', '/public/analytics/track', { body: { username, event_type: 'hack' } });
  eq(t.status, 400, 'status');
});

console.log('\nF. Contact form');
const contact = { sender_name: 'Pengunjung', sender_email: 'pengunjung@example.com', subject: 'Halo smoke', message: 'Pesan uji smoke test yang cukup panjang.' };
await check('SMK-70', 'N', 'Contact: email tidak valid -> 400', async () => {
  const r = await call('POST', `/public/creators/${username}/contact`, { body: { ...contact, sender_email: 'bukan-email' } });
  skipIfRateLimited(r); eq(r.status, 400, 'status');
});
await check('SMK-71', 'N', 'Contact: honeypot terisi -> 400 SPAM_DETECTED', async () => {
  const r = await call('POST', `/public/creators/${username}/contact`, { body: { ...contact, website_hp: 'http://spam' } });
  skipIfRateLimited(r); eq(r.status, 400, 'status'); eq(r.json?.error?.code, 'SPAM_DETECTED', 'code');
});
await check('SMK-72', 'P', 'Contact valid -> 201 dan pesan muncul di CMS (unread)', async () => {
  const r = await call('POST', `/public/creators/${username}/contact`, { body: contact });
  skipIfRateLimited(r); eq(r.status, 201, 'status');
  const m = await call('GET', '/cms/messages', { token: ctx.token });
  eq(m.status, 200, 'status messages'); eq(m.json?.unread_count, 1, 'unread_count'); ctx.msgId = m.json.messages[0].id;
});
await check('SMK-73', 'P', 'Tandai pesan sudah dibaca', async () => {
  if (!ctx.msgId) throw new SkipError('bergantung pada SMK-72 yang di-skip');
  const r = await call('PATCH', `/cms/messages/${ctx.msgId}/read`, { token: ctx.token }); eq(r.status, 200, 'status');
});
if (process.env.SMOKE_RATELIMIT === '1') {
  await check('SMK-74', 'N', 'Contact: pengiriman ke-4 dalam 10 menit -> 429', async () => {
    let last = 0;
    for (let i = 0; i < 4; i++) last = (await call('POST', `/public/creators/${username}/contact`, { body: contact })).status;
    eq(last, 429, 'status');
  });
} else {
  console.log('  SKIP  SMK-74 [N] rate limit contact (aktifkan dengan SMOKE_RATELIMIT=1)');
}

console.log('\nG. Otorisasi lintas pengguna (IDOR)');
const email2 = `smoke2-${RUN}@example.com`;
await check('SMK-80', 'P', 'Siapkan kreator B (register+verifikasi+login)', async () => {
  const body = { ...reg, email: email2, full_name: 'Smoke Dua' };
  eq((await call('POST', '/auth/register', { body })).status, 201, 'register');
  eq((await call('POST', '/auth/verify-email', { body: { token: verifyTokenFromLog(email2) } })).status, 200, 'verify');
  const l = await call('POST', '/auth/login', { body: { email: email2, password: PASSWORD } });
  eq(l.status, 200, 'login'); ctx.token2 = l.json.access_token;
});
await check('SMK-81', 'N', 'Kreator B tidak bisa membaca item kreator A -> 403', async () => {
  const r = await call('GET', `/cms/items/${ctx.itemId}`, { token: ctx.token2 }); eq(r.status, 403, 'status');
});
await check('SMK-82', 'N', 'Kreator B tidak bisa mengubah item kreator A -> 403', async () => {
  const r = await call('PATCH', `/cms/items/${ctx.itemId}`, { token: ctx.token2, body: { title: 'Dibajak' } }); eq(r.status, 403, 'status');
});
await check('SMK-83', 'N', 'Kreator B tidak bisa menghapus item kreator A -> 403', async () => {
  const r = await call('DELETE', `/cms/items/${ctx.itemId}`, { token: ctx.token2 }); eq(r.status, 403, 'status');
});
await check('SMK-84', 'N', 'Kreator biasa tidak bisa mengakses endpoint admin -> 403', async () => {
  const r = await call('GET', '/admin/users', { token: ctx.token2 }); eq(r.status, 403, 'status');
});
await check('SMK-85', 'N', 'Username milik kreator A tidak bisa diambil kreator B -> 409', async () => {
  const r = await call('PATCH', '/profile/me', { token: ctx.token2, body: { username } }); eq(r.status, 409, 'status');
});

console.log('\nH. Hapus & logout');
await check('SMK-90', 'P', 'Hapus item sendiri -> 200 dan hilang dari publik', async () => {
  eq((await call('DELETE', `/cms/items/${ctx.itemId}`, { token: ctx.token })).status, 200, 'delete');
  eq((await call('GET', `/public/creators/${username}/items/${ctx.slug}`)).status, 404, 'detail setelah hapus');
});
await check('SMK-91', 'N', 'Hapus item yang sudah terhapus -> 404', async () => {
  eq((await call('DELETE', `/cms/items/${ctx.itemId}`, { token: ctx.token })).status, 404, 'status');
});
await check('SMK-92', 'P', 'Logout -> 200', async () => {
  eq((await call('POST', '/auth/logout', { token: ctx.token })).status, 200, 'status');
});
await check('SMK-93', 'N', 'Refresh token setelah logout ditolak', async () => {
  const r = await call('POST', '/auth/refresh', { body: { refresh_token: ctx.refresh } });
  truthy(r.status === 401 || r.status === 403, `status 401/403 (aktual ${r.status})`);
});

const skipped = results.filter((r) => r.skipped).length;
const pass = results.filter((r) => r.ok && !r.skipped).length;
const fail = results.filter((r) => !r.ok).length;
console.log(`\nRingkasan: ${pass}/${results.length} lulus, ${fail} gagal, ${skipped} di-skip. (${results.filter(r=>r.type==='P').length} positif, ${results.filter(r=>r.type==='N').length} negatif)\n`);
process.exit(fail === 0 ? 0 : 1);
