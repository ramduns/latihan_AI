# PRD — Website Portfolio dengan CMS

> **Proyek:** Portfolio Website & CMS  
> **Folder Target:** `/Users/ramdan.agung/Documents/2026/Latihan AI`  
> **Status:** v1.1 — Dikonfirmasi Pengguna  
> **Tech Stack:** Frontend Vue.js, Backend Node.js, Database PostgreSQL  
> **Catatan:** Disusun dan disempurnakan dari baseline [PRD-Portfolio-CMS.md](../PRD-Portfolio-CMS.md) agar seluruh fitur dalam ruang lingkup memiliki *acceptance criteria* berformat *Given-When-Then*.

---

## 1. Latar Belakang & Tujuan Bisnis

### Problem Statement
Profesional kreatif (designer, developer, fotografer, ilustrator, video editor) maupun pencari kerja membutuhkan cara cepat dan profesional untuk menampilkan karya secara online. Solusi yang ada sering kali terlalu kompleks (seperti WordPress dengan banyak plugin) atau terlalu kaku (platform no-code yang membatasi struktur karya). Dibutuhkan website portfolio dengan CMS terintegrasi agar pemilik portfolio dapat mengunggah, mengatur, dan mempublikasikan karya secara mandiri tanpa menulis kode.

### Business Objectives
- Menyediakan platform portfolio dengan CMS yang mudah digunakan oleh non-developer.
- Memungkinkan upload dan pengelolaan karya (gambar, video, deskripsi, kategori/tag) secara mandiri.
- Menyediakan tampilan portfolio publik yang profesional, cepat, dan responsif di berbagai perangkat.
- Memungkinkan kustomisasi profil dan tampilan dasar (tema light/dark) tanpa coding.

### Business Outcomes
- Pengguna dapat mempublikasikan portfolio pertama dalam `< 5 menit` setelah registrasi.
- Pengguna dapat mengunggah dan memperbarui karya tanpa bantuan teknis.
- Portfolio tampil rapi dan profesional di desktop, tablet, dan mobile.

---

## 2. Target Pengguna (Persona)

| Persona | Siapa | Kebutuhan Utama | Pain Point |
|---|---|---|---|
| **Kreatif Profesional** | Designer, developer, fotografer, ilustrator, video editor | Menampilkan karya terbaik, mudah update, tampilan profesional | Platform lama terlalu kompleks atau kurang fleksibel |
| **Job Seeker** | Fresh graduate atau profesional yang mencari kerja | Portfolio online siap bagikan ke recruiter | Butuh portfolio cepat tanpa belajar coding |
| **Admin / Site Owner** | Pemilik platform atau pengelola utama | Mengelola akun, moderasi konten, memantau metrik dasar | Butuh kontrol atas konten dan kesehatan sistem |
| **Visitor / Recruiter** | Klien potensial, HR, atau pengunjung publik | Menjelajahi karya berdasarkan kategori dan menghubungi kreator | Sulit menemukan karya relevan atau kontak kreator |

---

## 3. Ruang Lingkup (Scope)

### In-Scope v1 (Must Have + Should Have Terpilih)
- Registrasi multi-user (banyak kreator dapat mendaftar), login, verifikasi email, lupa password, dan logout.
- Dashboard CMS untuk membuat, mengedit, menghapus, dan mempublikasikan (*draft/published*) item portfolio.
- Upload media (gambar & video) beserta preview sebelum publish.
- Kategorisasi portfolio menggunakan kategori dan tags.
- Drag & drop reorder urutan item portfolio di CMS.
- Halaman portfolio publik (`/<username>`): Gallery View (grid responsif) dan Detail View per karya.
- Filter karya berdasarkan kategori/tag dan pencarian dasar.
- Profil publik kreator (nama, bio, avatar, tautan media sosial).
- Pengaturan tema dasar (*Light / Dark mode*).
- Contact form di halaman portfolio publik dengan notifikasi email ke kreator.
- Analytics dasar di dashboard (jumlah views & klik item).
- Tombol social sharing pada halaman detail karya.
- Responsive design (mobile-first: mobile, tablet, desktop).
- SEO dasar (meta title, meta description, Open Graph tags, slug URL bersih).

### Fase Berikutnya / v2 (Deferred)
- Custom domain support *(ditunda ke fase pasca-v1)*.

### In-Scope (Could Have)
- Pilihan template layout (3–5 template).
- Watermark otomatis pada gambar yang diunggah.
- Export ringkasan portfolio ke PDF.

### Non-Goals (Won't Have — v1)
- Fitur e-commerce, checkout, atau penjualan karya berbayar.
- Multi-language content management untuk isi portfolio (v1 fokus pada UI Bahasa Indonesia/Inggris).
- Advanced animation / visual page builder bebas.
- Real-time multi-user collaboration pada satu item yang sama.

---

## 4. Prioritas Fitur (MoSCoW)

| ID | Prioritas | Fitur | Deskripsi Singkat |
|---|---|---|---|
| M1 | Must Have | Autentikasi & Akun | Register, verifikasi email, login (email/password & OAuth Google/GitHub), forgot/reset password, logout |
| M2 | Must Have | Dashboard CMS | Ringkasan status portfolio, daftar karya (draft/published), navigasi pengelolaan |
| M3 | Must Have | Manajemen Portfolio Item | CRUD karya: upload gambar/video, judul, slug, deskripsi, kategori, tags, status draft/published |
| M4 | Must Have | Profil & Tema Dasar | Edit nama tampilan, bio, avatar, social links, pilih tema Light/Dark |
| M5 | Must Have | Gallery Portfolio Publik | Grid responsif menampilkan karya berstatus published, filter kategori/tag, lazy loading |
| M6 | Must Have | Detail Portfolio Publik | Halaman detail karya (media viewer, deskripsi lengkap, tags, tautan eksternal) |
| M7 | Must Have | SEO Dasar & Responsif | Meta tags, OG tags, clean URL, mobile-first layout |
| S1 | Should Have | Reorder Portfolio Items | Ubah urutan tampil karya via drag & drop di CMS |
| S2 | Should Have | Contact Form Publik | Pengunjung mengirim pesan ke kreator melalui form dengan proteksi anti-spam |
| S3 | Should Have | Analytics Dasar | Pencatatan dan tampilan metrik views per portfolio & per item |
| S4 | Should Have | Social Sharing | Tombol bagikan tautan karya ke media sosial / salin link |
| S5 | Should Have | Custom Domain | Menghubungkan domain milik kreator ke halaman portfolio publik |
| C1 | Could Have | Pilihan Template | 3–5 pilihan tata letak halaman publik |
| C2 | Could Have | Watermark Otomatis | Penambahan watermark opsional saat upload gambar |
| C3 | Could Have | Export PDF | Unduh portfolio dalam format PDF |

---

## 5. User Stories

### Autentikasi & Profil
- **US-01:** As a new user, I want to register with email and password, so that I can create and manage my portfolio.
- **US-02:** As a user, I want to login with Google or GitHub, so that I can access my dashboard quickly.
- **US-03:** As a user, I want to reset my password via email, so that I can recover my account if I forget my credentials.
- **US-04:** As a user, I want to logout securely, so that my account stays protected on shared devices.
- **US-05:** As a user, I want to customize my profile (name, bio, avatar, social links) and theme (light/dark), so that my portfolio reflects my personal brand.

### Portfolio Management (CMS)
- **US-06:** As a user, I want to upload images or videos with title, description, category, and tags, so that I can showcase my work clearly.
- **US-07:** As a user, I want to save items as draft or publish them, so that I can prepare content before making it public.
- **US-08:** As a user, I want to edit or delete existing portfolio items, so that my portfolio stays accurate and up to date.
- **US-09:** As a user, I want to reorder my portfolio items, so that my best work appears first.
- **US-10:** As a user, I want to view basic analytics (views/clicks), so that I know which works attract the most attention.

### Portfolio Publik (Visitor)
- **US-11:** As a visitor, I want to browse a responsive gallery of published portfolio items, so that I can evaluate the creator's work on any device.
- **US-12:** As a visitor, I want to filter items by category or tag, so that I can quickly find relevant work.
- **US-13:** As a visitor, I want to open an item's detail page, so that I can view full media and read the project context.
- **US-14:** As a visitor, I want to send a message via the contact form, so that I can inquire about collaboration or hiring.
- **US-15:** As a visitor, I want to share a portfolio item link easily, so that I can recommend it to colleagues or hiring managers.

---

## 6. User Journey Tingkat Tinggi

### Journey 1: Kreator Baru → Publish Portfolio Pertama
1. Pengguna membuka landing page dan memilih **Mulai / Daftar**.
2. Pengguna mengisi form registrasi (nama, email, password) atau memilih OAuth.
3. Pengguna memverifikasi email melalui tautan verifikasi dan masuk ke Dashboard CMS.
4. Pengguna melengkapi profil singkat (bio, avatar, username/slug portfolio).
5. Pengguna menekan **Tambah Karya**, mengunggah media (gambar/video), mengisi judul, deskripsi, kategori, dan tags.
6. Pengguna melihat preview lalu menekan **Publish**.
7. Karya muncul di halaman portfolio publik (`/<username>` atau custom domain) dan siap dibagikan.

### Journey 2: Pengunjung → Jelajah Karya & Hubungi Kreator
1. Pengunjung membuka URL portfolio publik kreator.
2. Pengunjung melihat profil kreator dan grid karya yang sudah dipublikasikan.
3. Pengunjung memilih filter kategori/tag tertentu untuk menyaring karya.
4. Pengunjung mengklik salah satu karya untuk membuka halaman detail.
5. Pengunjung membuka bagian **Kontak**, mengisi form pesan, dan mengirimnya.
6. Kreator menerima notifikasi email berisi detail pesan pengunjung.

---

## 7. Acceptance Criteria (Given-When-Then)

### AC-01: Registrasi & Verifikasi Email (M1)
- **Given** pengguna berada di halaman registrasi dan belum memiliki akun
- **When** pengguna mengisi nama lengkap, email valid yang belum terdaftar, dan password minimal 8 karakter lalu menekan Daftar
- **Then** sistem membuat akun dengan status belum terverifikasi, mengirim email verifikasi, dan menampilkan instruksi cek email

### AC-02: Login & Proteksi Sesi (M1)
- **Given** pengguna sudah memiliki akun terverifikasi
- **When** pengguna memasukkan email dan password yang benar lalu menekan Masuk
- **Then** sistem membuat sesi autentikasi yang aman dan mengarahkan pengguna ke Dashboard CMS

### AC-03: Pembuatan & Upload Portfolio Item (M3)
- **Given** pengguna sudah login dan berada di halaman Tambah Karya pada Dashboard CMS
- **When** pengguna mengunggah media yang valid (gambar JPG/PNG/WebP/GIF maks. 10MB atau video MP4/WebM maks. 50MB), mengisi judul dan kategori, lalu menekan Simpan Draft atau Publish
- **Then** media tersimpan, preview ditampilkan, item tersimpan di database sesuai status yang dipilih, dan hanya item berstatus `published` yang tampil di halaman publik

### AC-04: Edit & Hapus Portfolio Item (M3)
- **Given** pengguna sudah login dan memiliki minimal satu item portfolio di Dashboard CMS
- **When** pengguna mengubah data item lalu menyimpan, atau memilih hapus dan mengonfirmasi penghapusan
- **Then** perubahan langsung terefleksi di CMS dan halaman publik (jika published), atau item terhapus permanen beserta file medianya dari daftar aktif

### AC-05: Pengaturan Profil & Tema (M4)
- **Given** pengguna berada di halaman Pengaturan Profil CMS
- **When** pengguna memperbarui bio, avatar, social links, atau mengubah tema antara Light dan Dark lalu menyimpan
- **Then** halaman portfolio publik menampilkan informasi profil terbaru dan menerapkan tema yang dipilih

### AC-06: Gallery View & Filter Kategori/Tag (M5)
- **Given** pengunjung membuka halaman portfolio publik milik kreator yang memiliki minimal 1 item `published`
- **When** halaman dimuat dan pengunjung memilih salah satu kategori atau tag
- **Then** gallery hanya menampilkan item `published` yang sesuai filter secara responsif dengan *lazy loading*, dan URL diperbarui dengan parameter filter

### AC-07: Halaman Detail Portfolio & SEO (M6, M7)
- **Given** pengunjung berada di Gallery View
- **When** pengunjung mengklik salah satu item portfolio
- **Then** halaman detail menampilkan media utama (gambar/video), judul, deskripsi, kategori, tags, serta meta tag SEO dan Open Graph yang sesuai dengan judul dan thumbnail item tersebut

### AC-08: Reorder Item Portfolio (S1)
- **Given** pengguna berada di daftar item Dashboard CMS
- **When** pengguna menggeser (*drag & drop*) posisi item lalu menyimpan urutan
- **Then** urutan tampilan item di halaman Gallery publik berubah mengikuti urutan terbaru

### AC-09: Contact Form Publik & Anti-Spam (S2)
- **Given** pengunjung berada di halaman portfolio publik
- **When** pengunjung mengisi nama, email valid, subjek, dan pesan lalu mengirim form
- **Then** sistem memvalidasi input dan proteksi rate-limit/anti-spam, mengirim email notifikasi ke kreator, menyimpan log pesan di CMS, dan menampilkan pesan sukses

### AC-10: Analytics Dasar (S3)
- **Given** pengunjung membuka halaman portfolio publik atau detail item
- **When** kunjungan tercatat (mengabaikan request bot dasar / duplikat cepat)
- **Then** metrik jumlah tayangan (*views*) pada Dashboard CMS bertambah dan ditampilkan per periode

### AC-11: Social Sharing (S4)
- **Given** pengunjung berada di halaman detail karya (`/<username>/<slug>`)
- **When** pengunjung menekan tombol Salin Link atau tombol bagikan ke media sosial (LinkedIn / X)
- **Then** URL kanonik karya disalin ke clipboard (dengan konfirmasi visual) atau tab berbagi media sosial terbuka dengan tautan dan judul karya yang sesuai

---

## 8. Metrik Keberhasilan (KPI)

| Metrik | Target |
|---|---|
| Time-to-Publish | `< 5 menit` dari registrasi hingga karya pertama live |
| Upload Success Rate | `> 99%` untuk file sesuai ketentuan ukuran & format |
| Largest Contentful Paint (LCP) | `< 3 detik` pada halaman publik |
| Mobile Usability / Performance (Lighthouse) | Skor `> 90` |
| Error Rate API | `< 1%` pada endpoint utama |

---

## 9. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Upload file berukuran terlalu besar | Loading lambat & biaya storage membengkak | Batasi ukuran file di client & server, lakukan kompresi/optimasi gambar otomatis |
| Spam pada Contact Form | Inbox kreator penuh spam | Terapkan rate limiting per IP, validasi ketat, dan proteksi CAPTCHA/honeypot |
| Akses tidak sah ke CMS pengguna lain | Kebocoran atau perusakan data portfolio | Terapkan RBAC & verifikasi kepemilikan resource (*ownership check*) di setiap endpoint |
| Konten media berbahaya (XSS/malware upload) | Celah keamanan aplikasi | Validasi MIME type & magic bytes di server, sanitasi input HTML/Markdown, simpan media di object storage terisolasi |

---

## 10. Keputusan Terkonfirmasi & Asumsi Eksplisit
1. **Model Produk (Terkonfirmasi):** Platform **multi-user** — banyak kreator dapat mendaftar, mengelola CMS masing-masing, dan memiliki halaman publik `/<username>`.
2. **Tech Stack (Terkonfirmasi):** Frontend **Vue.js**, Backend **Node.js**, Database **PostgreSQL**.
3. **Bahasa UI (Asumsi):** v1 menggunakan Bahasa Indonesia sebagai bahasa utama antarmuka (atau Bahasa Inggris sesuai preferensi pengguna).
4. **Hosting & Storage (Asumsi):** Media disimpan di object storage (mis. S3 / Cloudflare R2 / MinIO) agar persisten dan mendukung CDN.
