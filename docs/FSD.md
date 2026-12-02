# FSD — Website Portfolio dengan CMS

> **Proyek:** Portfolio Website & CMS  
> **Folder Target:** `/Users/ramdan.agung/Documents/2026/Latihan AI`  
> **Dokumen Acuan:** [PRD.md](./PRD.md)  
> **Status:** v1.1 — Dikonfirmasi Pengguna  
> **Tech Stack:** Frontend Vue.js, Backend Node.js, Database PostgreSQL  
> **Model Produk:** Multi-user (banyak kreator dapat mendaftar)

---

## 1. Gambaran Sistem & Arsitektur Fungsional

Sistem terdiri dari dua area utama:
1. **Public Portfolio Area** — Halaman publik yang dapat diakses tanpa login untuk melihat profil kreator, menjelajahi galeri karya, melihat detail karya, dan mengirim pesan kontak.
2. **CMS Dashboard Area** — Area terproteksi autentikasi bagi kreator (dan admin) untuk mengelola karya, media, profil, tema, pesan masuk, dan analitik dasar.

---

## 2. Matriks Hak Akses (RBAC)

| Peran (`Role`) | Deskripsi | Hak Akses |
|---|---|---|
| **Visitor (Public)** | Pengunjung tanpa login | Melihat profil publik, galeri karya berstatus `published`, detail karya `published`, filter kategori/tag, mengirim pesan via Contact Form |
| **Creator (Authenticated User)** | Pemilik portfolio yang terautentikasi | Semua akses Visitor + CRUD profil sendiri, CRUD karya milik sendiri (draft/published), upload/hapus media milik sendiri, reorder karya sendiri, melihat pesan masuk & analitik milik sendiri |
| **Admin (Site Owner)** | Pengelola platform | Semua akses Creator + melihat daftar user, menonaktifkan/memblokir akun pelanggar, moderasi/unpublish karya yang melanggar ketentuan, melihat metrik sistem global |

**Aturan Ownership (ABAC Tambahan):**
- Creator **hanya** dapat membaca, mengubah, mengurutkan, atau menghapus item portfolio, media, dan pesan kontak yang `user_id`-nya sama dengan ID pengguna yang sedang login. Setiap permintaan ke resource milik pengguna lain wajib ditolak (`403 Forbidden`).

---

## 3. Spesifikasi Fungsional per Layar & Fitur

### 3.1 Modul Autentikasi (`/register`, `/login`, `/forgot-password`, `/reset-password`)

#### Alur & Perilaku
1. **Registrasi:** Pengguna mengisi nama, email, password, dan konfirmasi password. Sistem melakukan hashing password (bcrypt/argon2), menyimpan akun dengan `email_verified = false`, mengirim token verifikasi (berlaku 24 jam) ke email pengguna.
2. **Verifikasi Email:** Mengklik tautan token mengubah `email_verified = true`. Token sekali pakai.
3. **Login Email/Password:** Memeriksa email, password hash, dan status akun (`active` & `email_verified`). Membatasi percobaan gagal (*rate limit*: maks. 5 kali gagal per 15 menit per IP/email).
4. **OAuth Login (Google / GitHub):** Jika email belum ada, sistem membuat akun baru dengan `email_verified = true` dan mengarahkan ke onboarding profil singkat (set username).
5. **Lupa & Reset Password:** Mengirim token reset password (berlaku 1 jam, sekali pakai) ke email terdaftar tanpa membocorkan apakah email terdaftar atau tidak pada respons UI.
6. **Logout:** Menghapus/mencabut sesi atau refresh token aktif dan mengarahkan ke halaman `/login`.

#### Validasi Input — Autentikasi
| Field | Tipe | Wajib | Aturan Validasi | Pesan Error Standar |
|---|---|---|---|---|
| `full_name` | String | Ya | 2–100 karakter, trim spasi berlebih | "Nama lengkap harus antara 2–100 karakter." |
| `email` | String (Email) | Ya | Format email valid RFC 5322, maks. 255 karakter, lowercase | "Format email tidak valid." / "Email sudah terdaftar." |
| `password` | String | Ya | Min. 8 karakter, maks. 128 karakter; minimal mengandung huruf dan angka | "Password minimal 8 karakter dengan kombinasi huruf dan angka." |
| `confirm_password` | String | Ya (Register/Reset) | Harus sama persis dengan `password` | "Konfirmasi password tidak cocok." |

---

### 3.2 Modul Dashboard CMS (`/dashboard`)

#### Alur & Perilaku
- Menampilkan ringkasan metrik: Total Karya (`Published` vs `Draft`), Total Tayangan (*Views*) 30 hari terakhir, dan Jumlah Pesan Masuk belum dibaca.
- Menampilkan daftar karya milik kreator dalam bentuk tabel/kartu dengan fitur:
  - Filter status (`All`, `Published`, `Draft`).
  - Pencarian berdasarkan judul/tag.
  - Aksi cepat: **Edit**, **Toggle Publish/Draft**, **Preview**, **Hapus** (dengan modal konfirmasi), dan **Drag & Drop Reorder** (`display_order`).
- **Empty State:** Jika belum ada karya, tampilkan panduan singkat dan tombol CTA **"Tambah Karya Pertama"**.

---

### 3.3 Modul Upload & Manajemen Portfolio Item (`/dashboard/items/new`, `/dashboard/items/:id/edit`)

#### Alur & Perilaku
1. **Upload Media:**
   - Mendukung upload satu media utama (gambar atau video) serta galeri media pendukung (opsional, maks. 10 file per item).
   - Validasi dilakukan di client (UX cepat) dan wajib diulang di server (validasi ekstensi, ukuran, dan *magic bytes* MIME type).
   - Untuk gambar: sistem menghasilkan versi teroptimasi (mis. WebP/thumbnail) dan menyimpan ke object storage dengan nama file acak (UUID) agar tidak terjadi path traversal atau tabrakan nama.
   - Menampilkan progress bar upload dan preview sebelum disimpan.
2. **Slug Otomatis:** `slug` dibuat otomatis dari `title` (lowercase, hyphenated), unik per `user_id`, dan dapat diedit manual oleh kreator.
3. **Status Publikasi:**
   - `draft`: Hanya terlihat oleh kreator di Dashboard CMS.
   - `published`: Terlihat di halaman portfolio publik dan terindeks oleh meta SEO.
4. **Penghapusan Item:** Saat item dihapus, sistem meminta konfirmasi pengguna, menghapus record (atau soft-delete dengan jadwal purge media), dan menghapus file terkait di object storage agar tidak ada *orphan file*.

#### Validasi Input — Portfolio Item
| Field | Tipe | Wajib | Aturan Validasi | Pesan Error Standar |
|---|---|---|---|---|
| `title` | String | Ya | 3–120 karakter | "Judul karya harus antara 3–120 karakter." |
| `slug` | String | Ya | 3–140 karakter, hanya `a-z`, `0-9`, `-`, unik per kreator | "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung." |
| `summary` | String | Tidak | Maks. 300 karakter | "Ringkasan maksimal 300 karakter." |
| `description` | Text / Markdown | Ya | 10–10.000 karakter, disanitasi dari script/XSS saat render | "Deskripsi minimal 10 karakter." |
| `category` | String / Enum | Ya | Pilih dari daftar kategori tersedia atau kategori kustom (maks. 50 karakter) | "Pilih atau masukkan kategori karya." |
| `tags` | Array\<String\> | Tidak | Maks. 10 tags per item; tiap tag 2–30 karakter alfanumerik/spasi/hyphen | "Maksimal 10 tag, masing-masing 2–30 karakter." |
| `media_image` | File | Ya* | Format: `JPG`, `JPEG`, `PNG`, `WebP`, `GIF`; maks. `10 MB` per file | "Format gambar harus JPG/PNG/WebP/GIF dengan ukuran maksimal 10 MB." |
| `media_video` | File | Ya* | Format: `MP4`, `WebM`; maks. `50 MB` per file | "Format video harus MP4/WebM dengan ukuran maksimal 50 MB." |
| `project_url` | URL | Tidak | Format `http://` atau `https://` valid, maks. 500 karakter | "URL proyek harus diawali http:// atau https://." |
| `status` | Enum | Ya | `draft` \| `published` | "Status publikasi tidak valid." |

*\*Catatan: Minimal 1 media utama (gambar atau video) wajib diunggah sebelum item dapat diubah ke status `published`.*

---

### 3.4 Modul Profil Kreator & Pengaturan Tema (`/dashboard/settings`)

#### Alur & Perilaku
- Kreator mengatur identitas publik (`username` sebagai URL publik `/<username>`, `display_name`, `headline`, `bio`, `avatar`, dan `social_links`).
- Kreator memilih tema tampilan publik: `light` atau `dark`.
- Perubahan `username` memvalidasi keunikan global dan tidak boleh menggunakan *reserved routes* (`admin`, `api`, `dashboard`, `login`, `register`, `settings`, `assets`).

#### Validasi Input — Profil & Pengaturan
| Field | Tipe | Wajib | Aturan Validasi |
|---|---|---|---|
| `username` | String | Ya | 3–30 karakter, `a-z`, `0-9`, `-`, `_`, unik global, bukan reserved word |
| `display_name` | String | Ya | 2–80 karakter |
| `headline` | String | Tidak | Maks. 120 karakter (mis. "UI/UX Designer & Illustrator") |
| `bio` | Text | Tidak | Maks. 1.000 karakter |
| `avatar` | File (Gambar) | Tidak | `JPG`, `PNG`, `WebP`; maks. `2 MB`; rasio disarankan 1:1 |
| `social_links` | JSON / Key-Value | Tidak | URL valid `https://` untuk GitHub, LinkedIn, Dribbble, Behance, Instagram, Website |
| `theme` | Enum | Ya | `light` \| `dark` (default: `light`) |

---

### 3.5 Modul Portfolio Publik (`/<username>` & `/<username>/<slug>`)

#### Layar 1: Gallery View (`/<username>`)
- Menampilkan header profil kreator (avatar, nama, headline, bio, social links, tombol Contact).
- Menampilkan filter bar kategori & tag (diambil dari item `published` milik kreator).
- Menampilkan grid karya responsif:
  - Desktop: 3 kolom
  - Tablet: 2 kolom
  - Mobile: 1 kolom
- Gambar menggunakan *lazy loading* dan aspect-ratio tetap agar tidak terjadi *Cumulative Layout Shift (CLS)*.
- Parameter filter disinkronkan dengan query string URL (`?category=ui-design&tag=mobile`) agar dapat di-bookmark atau dibagikan.

#### Layar 2: Detail View (`/<username>/<slug>`)
- Menampilkan media utama dalam ukuran penuh (image lightbox atau video player dengan kontrol standar).
- Menampilkan galeri gambar pendukung (jika ada), judul, kategori, tags, tanggal publikasi, deskripsi lengkap (sanitized), dan tautan eksternal (`project_url`).
- Menyediakan tombol **Bagikan** (salin link, LinkedIn, X/Twitter).
- Menghasilkan tag `<title>`, `<meta name="description">`, `og:title`, `og:description`, dan `og:image` secara dinamis per item.

---

### 3.6 Modul Contact Form Publik (`/<username>#contact`)

#### Alur & Perilaku
- Pengunjung mengisi nama, email, subjek, dan pesan.
- Dilindungi oleh *honeypot field* tersembunyi + *rate limiting* (maks. 3 pesan per 10 menit per IP) + verifikasi anti-bot (CAPTCHA jika terdeteksi anomali).
- Sistem menyimpan pesan ke tabel `contact_messages` (status `unread`) dan mengirim email notifikasi ke email kreator.

#### Validasi Input — Contact Form
| Field | Tipe | Wajib | Aturan Validasi |
|---|---|---|---|
| `sender_name` | String | Ya | 2–100 karakter |
| `sender_email` | String (Email) | Ya | Format email valid, maks. 255 karakter |
| `subject` | String | Ya | 3–150 karakter |
| `message` | Text | Ya | 10–2.000 karakter |

---

## 4. Skenario Gagal & Edge Cases

| Skenario | Kondisi Pemicu | Perilaku Sistem yang Diharapkan |
|---|---|---|
| **Upload terputus / timeout** | Koneksi pengguna putus saat upload file besar | Tampilkan pesan error yang jelas + tombol **"Coba Lagi"** tanpa menghapus input teks form yang sudah diisi |
| **File palsu (spoofed extension)** | File `.exe` atau `.svg` berisi script diubah ekstensinya menjadi `.jpg` | Server menolak upload dengan `400 Bad Request` berdasarkan pemeriksaan *magic bytes* & disallow SVG aktif |
| **Slug duplikat** | Kreator membuat dua karya dengan judul sama | Sistem otomatis menambahkan akhiran angka unik (mis. `desain-app-2`) saat generate otomatis, atau menampilkan error jika input manual duplikat |
| **Portfolio belum punya karya published** | Pengunjung membuka `/<username>` saat semua karya masih `draft` | Tampilkan profil kreator + empty state ramah ("Belum ada karya yang dipublikasikan.") tanpa error 404 |
| **Item masih Draft diakses langsung** | Pengunjung membuka `/<username>/<slug-draft>` | Kembalikan `404 Not Found` agar konten draft tidak bocor ke publik |
| **Username tidak ditemukan** | Pengunjung membuka `/<username-tidak-ada>` | Tampilkan halaman `404 Not Found` standar |
| **Quota storage tercapai** | Kreator mengunggah melebihi batas kuota akun *(Asumsi kuota default v1: 500 MB per kreator)* | Tolak upload dengan `413 Payload Too Large` / pesan kuota penuh dan sarankan hapus media lama |
| **Pengiriman Contact Form berulang** | Bot/user mengirim > 3 kali dalam 10 menit | Tolak dengan `429 Too Many Requests` dan tampilkan pesan tunggu beberapa menit |

---

## 5. Aturan Notifikasi, Email & Audit Log

### Notifikasi Email
1. **Verifikasi Akun:** Dikirim saat registrasi atau ganti email (isi: tautan verifikasi berlaku 24 jam).
2. **Reset Password:** Dikirim saat permintaan lupa password (isi: tautan reset berlaku 1 jam).
3. **Pesan Kontak Baru:** Dikirim ke kreator saat ada pengunjung mengirim Contact Form (isi: nama pengirim, email balasan `Reply-To`, subjek, cuplikan pesan, tautan ke Dashboard).

### Audit Log Keamanan & Aktivitas
Sistem mencatat log terstruktur (tanpa menyimpan password, token, atau secret) untuk event berikut:
- Registrasi, login berhasil, login gagal (beserta IP & timestamp), reset password.
- Perubahan status akun oleh Admin (suspend/unsuspend).
- Pembuatan, perubahan status (`draft`/`published`), dan penghapusan item portfolio.
- Upload dan penghapusan file media.

---

## 6. Kebutuhan Non-Fungsional (NFR)

| Kategori | Spesifikasi |
|---|---|
| **Performa** | - Halaman publik LCP `< 3 detik`, CLS `< 0.1`.<br>- API respons rata-rata `< 300 ms` (di luar proses upload/transcoding media).<br>- Gambar publik disajikan melalui CDN dengan format modern (WebP) dan *lazy loading*. |
| **Keamanan** | - Semua trafik wajib menggunakan HTTPS/TLS.<br>- Password di-hash menggunakan `bcrypt` (cost >= 12) atau `Argon2id`.<br>- Proteksi CSRF pada mutasi berbasis cookie/session, serta header keamanan HTTP (`CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`).<br>- Sanitasi HTML/Markdown untuk mencegah Stored XSS pada deskripsi karya dan bio.<br>- Tidak ada *secrets* atau kredensial pada kode sumber maupun respon API. |
| **Ketersediaan & Backup** | - Target uptime `99.5%` untuk halaman publik.<br>- Backup database otomatis harian dengan retensi minimal 7–14 hari. |
| **Privasi & Retensi Data** | - Email kreator tidak ditampilkan secara terbuka di halaman publik (kontak melalui Contact Form).<br>- Saat kreator menghapus akun atau item, file media di object storage wajib ikut dihapus permanen dalam maksimal 24 jam.<br>- IP pengunjung pada pencatatan analytics di-hash/dianonimkan sebelum disimpan. |

---

## 7. Keputusan Terkonfirmasi & Catatan Arsitektur Awal
1. **Model Pengguna:** **Multi-user** — banyak kreator dapat mendaftar dan masing-masing memiliki namespace `/<username>`.
2. **Tech Stack:**
   - **Frontend:** Vue.js (SPA/SSR sesuai desain teknis Software Engineer)
   - **Backend:** Node.js (REST API)
   - **Database:** PostgreSQL (relasional untuk users, portfolio_items, categories, tags, contact_messages, analytics_events, audit_logs)
3. **Cakupan Fitur v1:** Seluruh fitur *Must Have* ditambah **Contact Form**, **Social Sharing**, **Drag & Drop Reorder**, dan **Analytics Dasar**. Fitur *Custom Domain* ditunda ke fase berikutnya (v2).
