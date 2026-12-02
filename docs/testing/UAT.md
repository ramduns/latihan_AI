# UAT (User Acceptance Test) — Portfolio Website & CMS

| | |
|---|---|
| **Versi** | 1.0 — 2026-12-02 |
| **Disusun oleh** | Code Reviewer & QA |
| **Penguji (UAT)** | Pemilik produk / perwakilan kreator (diisi pengguna) |
| **Acuan** | `docs/PRD.md` §7 (AC-01–AC-11), `docs/FSD.md` §3–§4 |
| **Dokumen terkait** | [`SMOKE_TEST.md`](SMOKE_TEST.md), [`RPHUA.md`](RPHUA.md) |

## 1. Tujuan
Membuktikan, dari sudut pandang pengguna nyata (kreator dan pengunjung), bahwa sistem memenuhi seluruh *acceptance criteria* di PRD. Penguji tidak perlu paham kode — cukup mengikuti langkah dan mengisi kolom hasil.

## 2. Persiapan (±10 menit)
1. Jalankan smoke test dulu: `node scripts/smoke-test.mjs` → harus 100% lulus ([SMOKE_TEST.md](SMOKE_TEST.md)).
2. Buka http://localhost:5173 di browser (Chrome/Safari terbaru). Gunakan jendela biasa + 1 jendela *incognito* (sebagai pengunjung).
3. **Email verifikasi tidak dikirim ke inbox** (SMTP belum tersedia). Ambil tautan dari log:
   `docker logs portfolio-cms-api 2>&1 | grep -A3 "To=<email Anda>"` lalu buka tautan `http://localhost:5173/verify-email?token=...`.
4. Siapkan berkas uji: `foto.jpg`/`foto.png` (< 10 MB), `besar.jpg` (> 10 MB), `video.mp4` (< 50 MB), `dokumen.pdf`, dan satu berkas `palsu.jpg` (ubah nama ekstensi dari file `.txt`).
5. Siapkan 2 akun: **Kreator A** dan **Kreator B** (email berbeda, password mis. `Uji12345`).

## 3. Cara mengisi
- **Jenis:** **P** = positif (harus berhasil), **N** = negatif (harus ditolak/ditangani dengan pesan jelas).
- **Pra-UAT QA:** hasil pemeriksaan awal oleh QA (✔ = sudah dicoba & sesuai; ◐ = hanya diuji lewat API/smoke test; ○ = belum dijalankan). Ini **bukan** pengganti hasil UAT.
- **Hasil UAT:** isi **Lulus** / **Gagal** / **Blokir**; kolom *Catatan* untuk bukti (tangkapan layar, pesan error).

## 4. Skenario

### 4.1 Registrasi & verifikasi email (AC-01)
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-01 | P | `/register` → isi nama, email baru, password `Uji12345`, konfirmasi sama → **Daftar Sekarang** | Akun dibuat, muncul instruksi cek email; email verifikasi tercatat di log | ✔ (via API + UI verifikasi) | | |
| UAT-02 | N | Daftar dengan email yang sudah terdaftar | Pesan "Email sudah terdaftar." | ◐ | | |
| UAT-03 | N | Daftar dengan password `abcdefgh` (tanpa angka) / `abc1` (terlalu pendek) | Ditolak, pesan "Password minimal 8 karakter dengan kombinasi huruf dan angka." | ◐ | | |
| UAT-04 | N | Daftar dengan konfirmasi password berbeda | Ditolak, "Konfirmasi password tidak cocok." | ◐ | | |
| UAT-05 | N | Daftar dengan email `bukan-email` | Ditolak oleh form (format email tidak valid) | ✔ | | |
| UAT-06 | P | Buka tautan verifikasi dari log | Halaman "Email berhasil diverifikasi" + tombol ke Masuk | ✔ | | |
| UAT-07 | N | Buka tautan verifikasi yang sama / token ngawur untuk kedua kali | Pesan token tidak valid/kedaluwarsa, tidak crash | ◐ | | |

### 4.2 Login & proteksi sesi (AC-02)
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-10 | P | `/login` dengan akun terverifikasi | Masuk ke `/dashboard`, toast sukses | ✔ | | |
| UAT-11 | N | Login dengan password salah | "Email atau password salah." tetap di `/login` | ✔ | | |
| UAT-12 | N | Login akun yang belum diverifikasi | Ditolak dengan pesan belum terverifikasi | ◐ | | |
| UAT-13 | N | Gagal login 5–6× berturut-turut | Percobaan berikutnya diblokir sementara (rate limit, pesan "Terlalu banyak percobaan…") | ◐ | | |
| UAT-14 | N | Buka `/dashboard` tanpa login | Dialihkan ke `/login` | ✔ | | |
| UAT-15 | P | Klik **Keluar**, lalu tekan tombol Back browser | Kembali ke `/login`; halaman CMS tidak bisa diakses lagi | ○ | | |
| UAT-16 | P | **Lupa password** dengan email terdaftar & tidak terdaftar | Pesan yang sama untuk keduanya; tautan reset ada di log untuk email terdaftar | ◐ | | |

### 4.3 Pembuatan, upload, edit, hapus karya (AC-03, AC-04)
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-20 | P | **+ Tambah Karya** → isi judul, kategori, tag `desain, qa`, deskripsi → **Simpan Draft** | Karya tersimpan sebagai Draft, halaman edit terbuka, upload media aktif | ✔ | | |
| UAT-21 | P | Di halaman edit, unggah `foto.png` | Preview muncul, ditandai **Utama** | ✔ | | |
| UAT-22 | P | Klik **Publish Karya** | Status jadi Published; karya muncul di `/<username>` | ✔ | | |
| UAT-23 | N | Publish karya baru **tanpa** media | Ditolak: "Minimal 1 media utama wajib diunggah…" | ✔ | | |
| UAT-24 | N | Unggah `besar.jpg` (> 10 MB) | Ditolak dengan pesan ukuran maksimal 10 MB | ○ | | |
| UAT-25 | N | Unggah `dokumen.pdf` dan `palsu.jpg` | Keduanya ditolak (format tidak didukung / isi bukan gambar) | ◐ (palsu.jpg via API) | | |
| UAT-26 | N | Judul 2 karakter, deskripsi 5 karakter, slug `Slug Salah!`, URL proyek `ftp://x` | Setiap field menampilkan pesan validasi sesuai FSD §3.3 | ◐ | | |
| UAT-27 | N | Buat dua karya dengan slug sama (isi manual) | Pesan "Slug sudah digunakan pada karya lain." | ○ | | |
| UAT-28 | P | Ubah judul/deskripsi karya published → simpan → buka halaman publiknya | Perubahan langsung tampil | ○ | | |
| UAT-29 | P | **Jadikan Draft** pada karya published | Karya hilang dari halaman publik; membuka URL-nya langsung → 404 | ◐ | | |
| UAT-30 | P | **Hapus** karya → konfirmasi | Karya hilang dari daftar dan publik | ◐ (via API) | | |
| UAT-31 | N | **Hapus** karya → **batal** di dialog konfirmasi | Karya tetap ada | ○ | | |
| UAT-32 | N | Sebagai Kreator B, buka `/dashboard/items/<id-karya-A>/edit` | Akses ditolak / data tidak tampil | ◐ (API 403) | | |
| UAT-33 | N | Isi deskripsi dengan `<script>alert(1)</script>` lalu lihat halaman publik | Skrip **tidak** dieksekusi (teks disanitasi) | ◐ | | |

### 4.4 Profil & tema (AC-05)
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-40 | P | **Profil & Tema** → isi username, headline, bio, link GitHub `https://…` → **Simpan** | Toast sukses; `/<username>` menampilkan profil terbaru | ✔ | | |
| UAT-41 | P | Ganti tema ke **Dark** → simpan → buka halaman publik | Halaman publik tampil Dark | ◐ | | |
| UAT-42 | P | Unggah avatar JPG/PNG < 2 MB | Avatar tampil di header publik | ○ | | |
| UAT-43 | N | Unggah avatar > 2 MB atau `.gif` | Ditolak dengan pesan jelas | ○ | | |
| UAT-44 | N | Username `admin`, `Nama Salah!`, 2 karakter | Ditolak dengan pesan validasi | ◐ | | |
| UAT-45 | N | Kreator B memakai username milik A | Ditolak, "username sudah dipakai" | ◐ | | |
| UAT-46 | N | Link GitHub `javascript:alert(1)` atau `http://` | Ditolak, harus `https://` | ◐ | | |
| UAT-47 | N | Kosongkan link sosial → simpan | Tombol sosial yang kosong **tidak** tampil di halaman publik | ✔ | | |

### 4.5 Halaman publik, filter, detail, SEO (AC-06, AC-07)
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-50 | P | Di jendela *incognito* buka `/<username>` | Profil + grid karya published tampil tanpa login | ✔ | | |
| UAT-51 | P | Klik kategori / tag di filter | Grid hanya menampilkan yang sesuai; URL berisi parameter filter | ◐ (API) | | |
| UAT-52 | P | Klik kartu karya | Halaman detail: media utama, judul, deskripsi, kategori, tag | ✔ | | |
| UAT-53 | P | Lihat tab browser & *view source* halaman detail | `<title>` dan meta description/OG mengikuti judul & thumbnail karya | ○ | | |
| UAT-54 | N | Buka `/<username>` yang belum punya karya published | Profil + pesan "Belum ada karya yang dipublikasikan." (bukan 404) | ○ | | |
| UAT-55 | N | Buka `/<username-tidak-ada>` | Halaman 404 / pesan kreator tidak ditemukan | ✔ (lihat D-04) | | |
| UAT-56 | N | Buka `/<username>/<slug-draft>` atau slug ngawur | 404 "tidak ditemukan"; konten draft tidak bocor | ✔ | | |
| UAT-57 | N | Periksa halaman publik: apakah email kreator terlihat? | Email **tidak** tampil di mana pun | ◐ | | |

### 4.6 Reorder (AC-08)
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-60 | P | Dengan ≥ 2 karya, **seret** (drag & drop) atau pakai tombol ↑/↓ lalu simpan | Urutan di dashboard berubah dan **bertahan setelah refresh** | ○ (UI); ◐ (API) | | |
| UAT-61 | P | Buka halaman publik setelah reorder | Urutan grid mengikuti urutan terbaru | ○ | | |
| UAT-62 | N | Hanya 1 karya / karya paling atas ↑ | Tombol ↑ nonaktif, tidak error | ✔ (tombol nonaktif terlihat) | | |

### 4.7 Contact form & pesan (AC-09)
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-70 | P | Sebagai pengunjung isi form kontak lengkap → **Kirim Pesan** | Pesan sukses; pesan masuk di CMS **Pesan Masuk** (Baru); badge belum dibaca bertambah | ✔ | | |
| UAT-71 | P | Di CMS klik **Tandai Dibaca** | Status jadi dibaca, badge berkurang | ◐ | | |
| UAT-72 | N | Kirim form kosong | Field wajib ditandai, tidak terkirim | ✔ | | |
| UAT-73 | N | Email `bukan-email`, subjek 2 karakter, pesan 5 karakter | Ditolak dengan pesan validasi | ◐ | | |
| UAT-74 | N | Kirim 4× dalam 10 menit | Pengiriman ke-4 ditolak: "Terlalu banyak pesan dikirim…" (429) | ○ | | |
| UAT-75 | N | *(Teknis)* kirim dengan field tersembunyi `website_hp` terisi | Ditolak sebagai spam | ◐ | | |

### 4.8 Analytics & Social sharing (AC-10, AC-11)
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-80 | P | Buka halaman publik & detail dari jendela incognito, lalu lihat dashboard | **Tayangan (30 hari)** bertambah | ✔ | | |
| UAT-81 | N | Refresh cepat berkali-kali pada halaman yang sama | Tayangan tidak melonjak berlebihan (duplikat cepat diabaikan) | ○ | | |
| UAT-82 | P | Di detail karya klik **Salin Tautan** | Tautan kanonik tersalin, ada konfirmasi visual | ○ | | |
| UAT-83 | P | Klik **LinkedIn** / **X** | Tab baru terbuka dengan URL dan judul karya yang benar | ○ | | |
| UAT-84 | N | Tombol salin saat izin clipboard ditolak | Ada pesan alternatif, tidak crash | ○ | | |

### 4.9 Lintas fungsi: UI/UX, aksesibilitas, responsif
| ID | Jenis | Langkah | Hasil diharapkan | Pra-UAT QA | Hasil UAT | Catatan |
|---|---|---|---|---|---|---|
| UAT-90 | P | Navigasi hanya dengan keyboard (Tab/Enter) pada login → dashboard | Urutan fokus logis, indikator fokus jelas | ◐ (urutan Tab di login ✔) | | |
| UAT-91 | P | Buka beranda, dashboard, galeri publik di lebar ponsel (≈ 390 px) | Tanpa scroll horizontal, tombol mudah ditekan | ○ | | |
| UAT-92 | P | Beralih Light/Dark di beranda dan CMS | Teks tetap terbaca di kedua mode | ◐ | | |
| UAT-93 | P | Aktifkan *Reduce motion* di OS lalu buka beranda | Running text berhenti bergerak (tampil sebagai daftar) | ○ | | |
| UAT-94 | N | Matikan backend (`docker compose stop backend`) lalu muat halaman | Pesan error ramah + **Coba Lagi**, bukan halaman putih | ○ | | |
| UAT-95 | P | Dashboard dengan 0 karya | Empty state "Belum ada karya…" + tombol Tambah Karya Pertama | ✔ | | |

## 5. Ringkasan skenario
Total **64 skenario UAT** — 30 positif, 34 negatif. Skenario berstatus ○ wajib dijalankan penguji; ◐ tetap perlu dilihat di UI; ✔ cukup dikonfirmasi singkat.

## 6. Kriteria penerimaan UAT
- **Diterima:** 100% skenario positif Lulus, nol temuan **[Blocker]/[Major]**, skenario negatif Lulus atau temuan hanya **[Minor]** yang disepakati ditunda.
- **Ditolak:** ada skenario positif Gagal atau ada [Blocker]/[Major] terbuka → perbaikan → UAT ulang untuk skenario terkait (maks. 3 putaran sesuai aturan squad, setelah itu eskalasi).

## 7. Lembar persetujuan UAT
| Peran | Nama | Keputusan (Diterima / Ditolak / Diterima dengan catatan) | Tanggal | Tanda tangan |
|---|---|---|---|---|
| Pemilik produk / Penguji UAT | | | | |
| Code Reviewer & QA | | | | |
