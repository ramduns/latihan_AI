# Security Audit — Portfolio Website & CMS (lokal)
Tanggal: 2026-12-02 · Auditor: Security Engineer

## Keputusan: **Lulus Keamanan (khusus lingkungan localhost)**
Nol temuan Critical, nol High yang dapat dieksploitasi dalam konfigurasi saat ini. Satu advisory High dari dependensi (zod) dicatat sebagai risiko diterima bersyarat — wajib ditutup sebelum produksi.

## Temuan
- [High-advisory → Medium kontekstual] `backend/package.json` zod 3.25.76 (GHSA-mrhx-c7xc-m3w5, DoS memori pada koleksi besar). Mitigasi: body JSON dibatasi 1 MB (`backend/src/app.ts:39`). Perbaikan: upgrade ke zod ≥4.6.7 + tambahkan `.max()` pada `ordered_ids` (`backend/src/routes/cmsRoutes.ts:56`). Wajib sebelum produksi.
- [Medium] Secret default masih ada sebagai fallback (`docker-compose.yml` JWT_*, `backend/src/config/env.ts:64-66`), termasuk saat NODE_ENV=production. Lokal sudah memakai `.env` acak (tidak di-commit). Perbaikan: hapus default di compose/env.ts agar gagal bila kosong; ganti `POSTGRES_PASSWORD` (default `postgres`).
- [Low] Respons publik `/api/v1/public/creators/:username` membocorkan `user_id` (`publicRoutes.ts:68`). Kurangi field.
- [Low] Rute tak dikenal mengembalikan HTML default Express ("Cannot GET"); tambahkan handler 404 JSON.
- [Low] Refresh token di `localStorage` (`frontend/src/stores/auth.ts:9`); pertimbangkan cookie HttpOnly. `v-html` pada deskripsi aman karena disanitasi allowlist di server.
- [Low] CSP/HSTS dari helmet berlaku untuk API; frontend produksi perlu header sendiri di web server.
- [Low] 3 moderate di devDependency frontend (minimatch via vue-tsc) — tidak masuk runtime.

## Perbaikan yang saya terapkan
- Port Postgres & API di `docker-compose.yml` kini hanya `127.0.0.1` (sebelumnya semua interface).
- `.env` lokal (izin 600) berisi JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ANALYTICS_SALT acak + `EMAIL_LOG_BODY=true` (hanya dev, agar tautan verifikasi muncul di log); `.gitignore` dibuat.

## Pemeriksaan & hasil
- Auth: login sebelum verifikasi email ditolak; endpoint CMS/admin tanpa token 401; token user biasa ke admin 403; JWT `alg=none` 401.
- Upload: file teks berekstensi .png ditolak (magic bytes); PNG asli diterima.
- XSS: `<script>`, `onerror` pada judul/deskripsi dibersihkan server.
- Kepemilikan item: `requireOwnedItem` dipakai di 6 rute `:id` (review kode; uji dua-akun belum dijalankan).
- Secret scan source: tidak ada private key/AKIA. Riwayat git: tidak ada repo.
- `npm audit`: backend 1 high (zod), frontend 3 moderate (dev).
- Belum diuji: rate limit login, CSRF/refresh rotation, SMTP/OAuth/S3 (stub), image Docker scan.
