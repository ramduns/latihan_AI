# RPHUA — Rencana & Pelaporan Hasil Uji Akseptasi
**Portfolio Website & CMS** (Vue.js · Node.js/Express · PostgreSQL)

| | |
|---|---|
| **Versi / tanggal** | 1.0 — 2026-12-02 |
| **Disusun oleh** | Code Reviewer & QA |
| **Status dokumen** | Rencana final · Hasil smoke test terisi · Hasil UAT **menunggu penguji** |
| **Bagian dari** | Dokumen pengujian: [`SMOKE_TEST.md`](SMOKE_TEST.md) · [`UAT.md`](UAT.md) · RPHUA (dokumen ini) |

> **Catatan istilah:** singkatan "RPHUA" tidak ada di dokumen proyek, jadi diartikan sebagai **R**encana & **P**elaporan **H**asil **U**ji **A**kseptasi: satu dokumen payung yang memuat rencana uji, matriks keterlacakan, hasil, daftar temuan, dan keputusan. Kalau yang dimaksud format lain, bagian-bagiannya mudah disusun ulang.

---

## 1. Tujuan & ruang lingkup
- **Tujuan:** memberi keputusan berbasis bukti apakah Portfolio Website & CMS memenuhi seluruh *acceptance criteria* (AC-01–AC-11) di `docs/PRD.md` dan siap diterima pengguna.
- **Dalam lingkup:** registrasi/verifikasi email, login/sesi, CRUD karya + upload media, profil & tema, galeri/detail publik + SEO, reorder, contact form, analytics dasar, social sharing, otorisasi lintas pengguna, UI/UX dasar.
- **Di luar lingkup (tidak diuji):** OAuth Google/GitHub (belum ada kredensial), pengiriman SMTP asli (provider console), object storage S3 (memakai penyimpanan lokal), custom domain (ditunda ke v2), uji beban/performa Lighthouse, uji penetrasi mendalam (ranah Security Engineer — lihat `docs/SECURITY-AUDIT.md`), panel admin via UI.

## 2. Dokumen acuan
`docs/PRD.md` §7 · `docs/FSD.md` §3–§4, §6 · `docs/DESIGN.md` · `docs/TSD.md` · `docs/SECURITY-AUDIT.md`.

## 3. Lingkungan uji
| Komponen | Nilai |
|---|---|
| Frontend | Vite dev server, http://localhost:5173 |
| Backend | Container `portfolio-cms-api` (Node, port 4000) |
| Database | Container `portfolio-cms-db` (PostgreSQL 16, port 5432) |
| Email | Provider console (token diambil dari `docker logs portfolio-cms-api`) |
| Media | Penyimpanan lokal `/uploads` |
| Peramban | Chromium (browser OpenBot) — penguji UAT: Chrome/Safari terbaru |
| Data | Akun & karya uji sintetis `@example.com`; bukan data nyata |

## 4. Strategi & tingkat pengujian
| Tingkat | Cara | Pelaksana | Dokumen |
|---|---|---|---|
| Statis & unit/integrasi | `typecheck`, `lint`, `vitest` (pg-mem), `build` | QA | bagian §7.1 |
| **Smoke test** otomatis (API+proxy) | `node scripts/smoke-test.mjs` — 59 pemeriksaan positif & negatif | QA | [SMOKE_TEST.md](SMOKE_TEST.md) |
| Smoke test manual UI | 6 langkah singkat | QA / penguji | SMOKE_TEST.md §7 |
| **UAT** | 64 skenario berbasis AC, positif & negatif, dijalankan di UI | Pengguna / pemilik produk | [UAT.md](UAT.md) |
| Regresi | Smoke test diulang setelah tiap perbaikan | QA | §7.3 |

**Teknik skenario:** positif (alur normal), negatif (input ilegal/kosong, akses tanpa izin & lintas pengguna, file palsu, rate limit, spam), batas (panjang karakter, kuota, duplikasi), UI/UX (state loading/empty/error, keyboard, responsif).

## 5. Kriteria masuk & keluar
**Masuk UAT:** smoke test 100% lulus (tanpa FAIL) · `typecheck/lint/test/build` lolos · nol [Blocker]/[Major] terbuka · data uji & akun siap.
**Keluar (UAT diterima):** 100% skenario positif Lulus · nol [Blocker]/[Major] terbuka · temuan [Minor] terbuka disetujui pemilik produk · lembar persetujuan di UAT.md §7 ditandatangani.
**Siklus perbaikan:** maksimal 3 putaran; lewat dari itu eskalasi ke pengguna.

## 6. Matriks keterlacakan (AC → pengujian)
| AC | Fitur | Smoke test | UAT | Status smoke | Status UAT |
|---|---|---|---|---|---|
| AC-01 | Registrasi & verifikasi email | SMK-10–17, 80 | UAT-01–07 | Lulus | Menunggu |
| AC-02 | Login & proteksi sesi | SMK-15, 18–24, 92–93 | UAT-10–16 | Lulus | Menunggu |
| AC-03 | Buat & upload karya | SMK-40–49 | UAT-20–27, 33 | Lulus | Menunggu |
| AC-04 | Edit & hapus karya | SMK-50, 90–91 | UAT-28–32 | Lulus | Menunggu |
| AC-05 | Profil & tema | SMK-30–33 | UAT-40–47 | Lulus | Menunggu |
| AC-06 | Galeri & filter | SMK-60–61 | UAT-50–51, 54 | Lulus | Menunggu |
| AC-07 | Detail & SEO | SMK-62–65 | UAT-52–53, 55–57 | Lulus | Menunggu |
| AC-08 | Reorder | SMK-51–52 | UAT-60–62 | Lulus (API) | Menunggu — drag & drop UI belum diverifikasi |
| AC-09 | Contact form & anti-spam | SMK-70–74 | UAT-70–75 | Lulus* | Menunggu |
| AC-10 | Analytics | SMK-66–67 | UAT-80–81 | Lulus | Menunggu |
| AC-11 | Social sharing | — (fungsi sisi klien) | UAT-82–84 | Tidak ada cakupan otomatis | Menunggu |
| NFR | Keamanan/otorisasi/privasi | SMK-21–22, 45–46, 65, 81–85 | UAT-32–33, 57 | Lulus | Menunggu |

*\* SMK-70–73 membutuhkan kuota contact IP yang masih ada; lihat §8 (R-02).*

## 7. Hasil pelaksanaan (QA, 2026-12-02)

### 7.1 Pemeriksaan teknis (dijalankan ulang setelah edit terakhir)
| Pemeriksaan | Hasil |
|---|---|
| Backend `typecheck` | Lolos |
| Backend `lint` | Lolos |
| Backend `vitest` | 6/6 tes lolos (2 berkas; memakai pg-mem, bukan PostgreSQL asli) |
| Backend `build` | Lolos |
| Frontend `vue-tsc` | Lolos |
| Frontend `vite build` | Lolos |

### 7.2 Smoke test otomatis
Perintah: `node scripts/smoke-test.mjs` (PostgreSQL asli di Docker, backend container, frontend dev server).

| Run | Hasil | Catatan |
|---|---|---|
| Run bersih terakhir (setelah semua perbaikan) | **58/58 lulus, 0 gagal, 0 di-skip** (23 positif, 35 negatif) | Run pertama pada build ini juga 58/58 |
| Mode `SMOKE_RATELIMIT=1` | **SMK-74 lulus** (pengiriman ke-4 → 429) | Pada run itu SMK-70–73 gagal karena kuota contact IP sudah terpakai run sebelumnya. Ini cacat desain skrip, bukan bug aplikasi (R-02); skrip diperbaiki agar mem-*skip* pada 429 (diverifikasi: 54 lulus, 0 gagal, 4 skip) |

Cakupan: infrastruktur 4 · autentikasi 15 · profil 4 · CMS item 13 · publik 8 · contact 4 · otorisasi lintas pengguna 6 · hapus/logout 4 (+1 opsional SMK-74).
Hasil dibandingkan dengan harapan di SMOKE_TEST.md §6; tidak ada skenario yang dilewati untuk menyembunyikan kegagalan.

### 7.3 Pra-UAT QA di UI nyata (bukan pengganti UAT pengguna)
Dijalankan di browser: beranda (running text tampil), registrasi, verifikasi email dari log, login benar/salah, penjaga rute `/dashboard`, dashboard kosong, buat draft, unggah gambar, publish, pengaturan profil, galeri & detail publik, kirim pesan kontak, pesan di CMS, tayangan di dashboard, 404 user/slug, validasi form kosong, urutan Tab di login.
**Belum dijalankan di UI:** drag & drop reorder, unggah avatar, salin tautan/bagikan, filter via URL, hapus dari UI (dialog konfirmasi), lupa/reset password di UI, tampilan ponsel, *reduced motion*, uji peramban selain Chromium.

### 7.4 Daftar temuan
| ID | Level | Temuan | Lokasi / langkah reproduksi | Status |
|---|---|---|---|---|
| D-01 | **[Blocker]** | Publish/simpan karya gagal **HTTP 500** bila memakai tag 1–2 karakter (mis. `qa`). Penyebab: `slugify()` memakai fallback acak (`item-<timestamp>`) untuk teks < 3 karakter, sehingga tag yang sama dibuat dua kali dan melanggar batas unik `tags_name_key`. | `backend/src/repositories/portfolioRepository.ts` (`syncTags`). Repro: draft bertag `qa`, lalu Publish. | **Diperbaiki & diverifikasi** (+ tes regresi di `tests/integration.test.ts`, SMK-43/50) |
| D-02 | **[Major]** | Pelacakan tayangan memanggil `/analytics/track` → 404; tayangan tidak pernah tercatat. Seharusnya `/public/analytics/track`. | `frontend/src/views/public/PortfolioGalleryView.vue`, `PortfolioItemDetailView.vue` | **Diperbaiki & diverifikasi** (SMK-66; dashboard menghitung tayangan) |
| D-03 | [Minor] | Link sosial bernilai kosong tetap tampil (github/website/linkedin tanpa URL) di header publik. | `frontend/src/components/public/CreatorHeader.vue` | **Diperbaiki & diverifikasi** (UAT-47) |
| D-04 | [Minor] | `/<username-tidak-ada>` menampilkan toast error + tombol **Coba Lagi** pada kartu error, bukan halaman 404 standar seperti FSD §4. Tombol "Coba Lagi" menyesatkan untuk 404. | `frontend/src/views/public/PortfolioGalleryView.vue`. Repro: buka `/tidak-ada-user-xyz`. Saran: pada status 404 arahkan ke `NotFoundView`. | **Terbuka** |
| D-05 | [Minor] | Tombol **Publish Karya** pada halaman *Tambah Karya* tidak bisa berhasil (media baru bisa diunggah setelah Simpan Draft). Pesan error benar, tetapi alurnya membingungkan. | `/dashboard/items/new`. Saran: nonaktifkan Publish di mode baru atau beri petunjuk "Simpan draft dulu". | **Terbuka** |
| D-06 | [Minor] | Setelah daftar, username kosong sehingga URL publik belum ada, tanpa onboarding/petunjuk di dashboard. | `/dashboard`, `/dashboard/settings`. Saran: banner "Atur username untuk mengaktifkan halaman publik". | **Terbuka** |
| D-07 | Info | Email verifikasi & reset tidak terkirim ke inbox (provider console). Bukan cacat kode; batasan lingkungan. | `docker logs portfolio-cms-api` | Batasan diketahui (R-01) |

Ringkasan: **1 Blocker, 1 Major diperbaiki; 0 Blocker/Major terbuka; 3 Minor terbuka (D-04–D-06).**

## 8. Risiko & batasan
| ID | Risiko / batasan | Dampak | Mitigasi |
|---|---|---|---|
| R-01 | Email tidak terkirim (SMTP belum ada); verifikasi lewat log | Penguji non-teknis tidak bisa verifikasi sendiri | Bantu ambil tautan dari log; sambungkan SMTP sebelum UAT lanjutan/staging |
| R-02 | Limiter contact form **per IP, 3×/10 menit**, dibagi antara smoke test dan UAT-70–75 | Smoke run berulang atau UAT contact bisa kena 429 | Smoke test men-*skip* (bukan lulus palsu) pada 429; jalankan smoke ≤ sekali per 10 menit sebelum UAT contact; `SMOKE_RATELIMIT=1` hanya bila kuota segar |
| R-03 | Tes backend memakai pg-mem, bukan PostgreSQL asli | Perbedaan perilaku SQL tidak terdeteksi (D-01 baru ketahuan lewat PostgreSQL asli) | Smoke test berjalan ke PostgreSQL asli di Docker; pertimbangkan Testcontainers/CI |
| R-04 | OAuth, S3, SMTP, custom domain tidak diuji | Fitur itu belum terjamin | Uji setelah kredensial tersedia |
| R-05 | Smoke test menyisakan akun/karya uji di DB lokal | Data uji menumpuk | Reset volume DB lokal bila perlu (hanya setelah izin pengguna) |
| R-06 | Gerbang rilis: belum ada keputusan **Lulus Keamanan** dari Security Engineer pada build terbaru; perubahan UI terbaru (Marquee/tokens) belum di-commit & belum direview baris demi baris | Tidak boleh ke produksi | Ikuti urutan gate squad |

## 9. Keputusan QA saat ini
- **Smoke test: LULUS** (tanpa FAIL; lihat §7.2).
- **Gerbang kualitas keseluruhan: BELUM DIPUTUSKAN — menunggu UAT.** Dasar: nol [Blocker]/[Major] terbuka dan pemeriksaan teknis lolos, tetapi sebagian AC (reorder drag & drop, avatar, social sharing, responsif ponsel, SEO meta) belum dibuktikan di UI. Keputusan **Lulus** diberikan hanya setelah UAT selesai dan lembar persetujuan terisi.
- Tidak ada rilis produksi sebelum **Lulus Keamanan** (Security Engineer) dan **Lulus** (QA).

## 10. Jadwal & peran
| Langkah | Pelaksana | Estimasi |
|---|---|---|
| Smoke test otomatis + UI singkat | QA | 10–15 menit |
| UAT skenario ○/◐ lalu ✔ | Pemilik produk | 2–3 jam |
| Perbaikan temuan (maks. 3 putaran) | UI Engineer / Software Engineer | sesuai temuan |
| Re-test & regresi | QA | 30–60 menit per putaran |
| Penandatanganan UAT | Pemilik produk + QA | — |

## 11. Persetujuan
| Peran | Nama | Keputusan | Tanggal | Tanda tangan |
|---|---|---|---|---|
| Pemilik produk | | | | |
| Code Reviewer & QA | | | | |
| Security Engineer | | | | |
