# Smoke Test — Portfolio Website & CMS

| | |
|---|---|
| **Versi** | 1.0 — 2026-12-02 |
| **Disusun oleh** | Code Reviewer & QA |
| **Acuan** | `docs/PRD.md` (AC-01–AC-11), `docs/FSD.md` §3–§4, `docs/TSD.md` |
| **Skrip otomatis** | [`scripts/smoke-test.mjs`](../../scripts/smoke-test.mjs) |
| **Dokumen terkait** | [`UAT.md`](UAT.md), [`RPHUA.md`](RPHUA.md) |

## 1. Tujuan
Memastikan, dalam hitungan detik, bahwa build yang baru dijalankan **hidup dan fungsi inti tidak rusak** sebelum pengujian yang lebih dalam (UAT, regresi penuh). Jika smoke test gagal, build **ditolak** dan tidak dilanjutkan ke UAT.

## 2. Kapan dijalankan
- Setelah `docker compose up -d --build` atau setelah deploy/perubahan kode backend.
- Sebelum setiap sesi UAT.
- Setelah perbaikan bug (sebagai cek regresi cepat).

## 3. Prasyarat
1. Docker/Colima berjalan: `docker ps` menampilkan `portfolio-cms-api` dan `portfolio-cms-db` berstatus *healthy* (setelah restart Mac: `colima start`, lalu `docker compose up -d`).
2. Frontend berjalan: `cd frontend && npm run dev` (http://localhost:5173).
3. Node.js ≥ 18 dan perintah `docker` tersedia di PATH.
4. `EMAIL_LOG_BODY=true` pada backend lokal (sudah diatur di `docker-compose.yml`). Skrip mengambil token verifikasi email dari `docker logs portfolio-cms-api`, karena SMTP belum tersedia.

## 4. Cara menjalankan
```bash
cd "/Users/ramdan.agung/Documents/2026/Latihan AI"
node scripts/smoke-test.mjs                       # standar (58 pemeriksaan, ±10 detik)
SMOKE_RATELIMIT=1 node scripts/smoke-test.mjs     # + uji 429 contact form (menghabiskan kuota contact IP ini 10 menit)
API_URL=http://host:4000 WEB_URL=http://host:5173 node scripts/smoke-test.mjs   # target lain
```
Kode keluar `0` = semua lulus, `1` = ada yang gagal. Setiap run membuat dua akun uji acak `smoke-*@example.com` (sampah uji tetap tersimpan di DB lokal; tidak menyentuh data lain). **Jangan jalankan terhadap produksi.**

## 5. Kriteria
- **Lulus:** semua pemeriksaan `PASS` (kecuali yang ditandai `SKIP` secara sengaja).
- **Gagal:** satu saja `FAIL` pada kategori A–D → hentikan, laporkan, perbaiki dulu.

## 6. Daftar skenario
Jenis: **P** = positif (alur harus berhasil), **N** = negatif (input/akses buruk harus ditolak dengan benar).

| ID | Jenis | Skenario | Hasil diharapkan | Acuan |
|---|---|---|---|---|
| **A. Infrastruktur** |||||
| SMK-01 | P | `GET /health` | 200 `{"status":"ok"}` | NFR |
| SMK-02 | P | Buka beranda frontend | HTTP 200, elemen `#app` ada | — |
| SMK-03 | P | Proxy frontend `/api` → backend | Permintaan sampai ke backend (404 dari API untuk user fiktif) | — |
| SMK-04 | N | Rute API tidak dikenal | 404 terkendali | — |
| **B. Autentikasi** |||||
| SMK-10 | N | Registrasi tanpa field wajib | 400 `VALIDATION_ERROR` | AC-01, FSD 3.1 |
| SMK-11 | N | Registrasi, password tanpa angka | 400 | AC-01 |
| SMK-12 | N | Registrasi, konfirmasi password beda | 400 | AC-01 |
| SMK-13 | P | Registrasi valid | 201, `email_verified=false` | AC-01 |
| SMK-14 | N | Registrasi email sama | 409 `EMAIL_ALREADY_EXISTS` | AC-01 |
| SMK-15 | N | Login sebelum verifikasi email | 403 | AC-02 |
| SMK-16 | N | Verifikasi dengan token palsu | 4xx | AC-01 |
| SMK-17 | P | Verifikasi dengan token dari log | 200 | AC-01 |
| SMK-18 | N | Login password salah | 401 `INVALID_CREDENTIALS` | AC-02 |
| SMK-19 | P | Login benar | 200 + `access_token` | AC-02 |
| SMK-20 | P | Refresh token | 200 + token baru | AC-02 |
| SMK-21 | N | `/cms/items` tanpa token | 401 | AC-02 |
| SMK-22 | N | `/cms/items` token rusak | 401 | AC-02 |
| SMK-23 | N | 6× login gagal (email fiktif) | percobaan ke-6 → 429 | FSD 3.1 (rate limit) |
| SMK-24 | P | Lupa password email terdaftar vs tidak | Respons identik (tidak membocorkan akun) | FSD 3.1 |
| **C. Profil** |||||
| SMK-30 | N | Username reserved (`admin`) | 4xx | FSD 3.4 |
| SMK-31 | N | Username berformat ilegal | 400 | FSD 3.4 |
| SMK-32 | N | Link sosial `javascript:` | 400 | FSD 3.4 |
| SMK-33 | P | Set username, headline, tema dark | 200, tersimpan | AC-05 |
| **D. CMS — item portfolio** |||||
| SMK-40 | N | Judul < 3 karakter | 400 | AC-03 |
| SMK-41 | N | Slug ilegal | 400 | AC-03 |
| SMK-42 | N | `project_url` bukan http(s) | 400 | AC-03 |
| SMK-43 | P | Buat draft + tag pendek (`qa`), deskripsi berisi `<script>` | 201; `<script>` disanitasi | AC-03 |
| SMK-44 | N | Publish tanpa media | 400 `MEDIA_REQUIRED_FOR_PUBLISH` | AC-03 |
| SMK-45 | N | Upload file palsu berekstensi `.jpg` | 400 `INVALID_MEDIA_TYPE` | FSD §4 |
| SMK-46 | N | Upload SVG berskrip | 400 | FSD §4 |
| SMK-47 | P | Upload PNG valid | 201, `is_primary=true` | AC-03 |
| SMK-48 | P | Media dapat diakses via `/uploads` | 200 | AC-03 |
| SMK-49 | N | Draft tidak tampil di publik | detail 404, galeri kosong | AC-03, FSD §4 |
| SMK-50 | P | Publish setelah ada media (tag disinkron ulang) | 200 `published` | AC-03/04 |
| SMK-51 | N | Reorder dengan ID bukan UUID | 400 | AC-08 |
| SMK-52 | P | Reorder item sendiri | 200 | AC-08 |
| **E. Halaman publik** |||||
| SMK-60 | P | Galeri memuat item published | 1 item | AC-06 |
| SMK-61 | P | Filter kategori | cocok → 1, kategori lain → 0 | AC-06 |
| SMK-62 | P | Detail memuat SEO | `seo.title`, `canonical_url` ada | AC-07 |
| SMK-63 | N | Username tidak ada | 404 | FSD §4 |
| SMK-64 | N | Slug tidak ada | 404 | FSD §4 |
| SMK-65 | N | Respons publik tidak memuat email/password | bersih | NFR Privasi |
| SMK-66 | P | Tayangan tercatat → dashboard bertambah | `total_views ≥ 1` | AC-10 |
| SMK-67 | N | `event_type` ilegal | 400 | AC-10 |
| **F. Contact form** |||||
| SMK-70 | N | Email pengirim tidak valid | 400 | AC-09 |
| SMK-71 | N | Honeypot terisi | 400 `SPAM_DETECTED` | AC-09 |
| SMK-72 | P | Kirim valid | 201; pesan tampil di CMS (unread=1) | AC-09 |
| SMK-73 | P | Tandai dibaca | 200 | AC-09 |
| SMK-74 | N | Kirim ke-4 dalam 10 menit | 429 *(opsional, `SMOKE_RATELIMIT=1`)* | AC-09, FSD §4 |
| **G. Otorisasi lintas pengguna** |||||
| SMK-80 | P | Siapkan kreator B | register+verifikasi+login sukses | AC-01/02 |
| SMK-81 | N | B membaca item A | 403 | NFR Keamanan |
| SMK-82 | N | B mengubah item A | 403 | NFR Keamanan |
| SMK-83 | N | B menghapus item A | 403 | NFR Keamanan |
| SMK-84 | N | Kreator biasa → `/admin/users` | 403 | RBAC FSD §2 |
| SMK-85 | N | B mengambil username milik A | 409 | FSD 3.4 |
| **H. Hapus & logout** |||||
| SMK-90 | P | Hapus item sendiri | 200; hilang dari publik | AC-04 |
| SMK-91 | N | Hapus item yang sudah terhapus | 404 | AC-04 |
| SMK-92 | P | Logout | 200 | FSD 3.1 |
| SMK-93 | N | Refresh setelah logout | 401/403 | FSD 3.1 |

Total: **59 skenario** — 23 positif, 35 negatif, 1 opsional (SMK-74).

## 7. Smoke test manual UI (±5 menit, jalankan setelah skrip lulus)
| ID | Jenis | Langkah | Hasil diharapkan |
|---|---|---|---|
| SMK-UI-01 | P | Buka http://localhost:5173 | Beranda tampil, running text bergerak, tombol *Daftar*/*Masuk* ada |
| SMK-UI-02 | P | Login akun terverifikasi | Diarahkan ke `/dashboard`, toast sukses |
| SMK-UI-03 | N | Login dengan password salah | Pesan "Email atau password salah." dan tetap di `/login` |
| SMK-UI-04 | N | Buka `/dashboard` tanpa login | Dialihkan ke `/login` |
| SMK-UI-05 | P | Buka `/<username>` kreator yang punya karya published | Header profil, grid karya, form kontak tampil |
| SMK-UI-06 | N | Buka `/<username-tidak-ada>` | Pesan "Kreator tidak ditemukan" (lihat temuan D-04 di RPHUA) |

## 8. Hasil run terakhir
Lihat [`RPHUA.md` §7](RPHUA.md) untuk hasil terkini dan temuan.
