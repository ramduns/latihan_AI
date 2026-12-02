# PRD — Portfolio Website dengan CMS

## 1. Latar Belakang & Tujuan Bisnis

### Problem Statement
Profesional kreatif (designer, developer, fotografer, dll.) membutuhkan cara mudah untuk menampilkan karya mereka secara online. Solusi yang ada saat ini seringkali terlalu kompleks (WordPress + plugin) atau terlalu terbatas (platform no-code). Dibutuhkan portfolio website yang mudah dikelola melalui CMS tanpa perlu coding.

### Business Objectives
- Menyediakan platform portfolio yang mudah digunakan oleh non-developer
- Memungkinkan upload dan pengelolaan karya (gambar, video, deskripsi) secara mandiri
- Menyediakan tampilan portfolio yang profesional dan responsif
- Memungkinkan kustomisasi tampilan dasar (tema, layout) tanpa coding

### Business Outcomes
- User dapat publish portfolio dalam < 5 menit setelah registrasi
- User dapat upload dan kelola karya tanpa bantuan teknis
- Portfolio tampil profesional di semua device

## 2. Target Pengguna (Persona)

### Persona 1: Kreatif Profesional
- **Siapa:** Designer, developer, fotografer, ilustrator, video editor
- **Kebutuhan:** Menampilkan karya terbaik, mudah update, tampilan profesional
- **Pain point:** WordPress terlalu kompleks, platform no-code terlalu terbatas

### Persona 2: Job Seeker
- **Siapa:** Fresh graduate atau profesional yang sedang mencari kerja
- **Kebutuhan:** Portfolio online yang bisa di-share ke recruiter
- **Pain point:** Perlu portfolio cepat tanpa belajar coding

### Persona 3: Admin/Site Owner
- **Siapa:** Pemilik platform atau agensi yang mengelola multiple portfolio
- **Kebutuhan:** Dashboard admin, manajemen user, analytics
- **Pain point:** Butuh kontrol penuh atas konten dan user

## 3. Ruang Lingkup (Scope)

### In-Scope (Must Have)
- Registrasi & login user (email/password + social login)
- Dashboard CMS untuk upload & kelola portfolio items
- Upload media (gambar, video) dengan preview
- Kategorisasi portfolio (tags, kategori)
- Tampilan portfolio publik (gallery, detail page)
- Responsive design (mobile, tablet, desktop)
- SEO dasar (meta tags, OG tags)
- Tema dasar (light/dark mode)

### In-Scope (Should Have)
- Custom domain support
- Analytics dasar (views, clicks)
- Contact form di portfolio
- Social sharing buttons
- Drag & drop reorder portfolio items

### In-Scope (Could Have)
- Template pilihan (3-5 template)
- Watermark otomatis pada gambar
- Export portfolio ke PDF

### Non-Goals (Won't Have)
- E-commerce / penjualan karya
- Multi-language support (v1)
- Advanced animation builder
- Real-time collaboration

## 4. Fitur Terprioritas (MoSCoW)

### Must Have
| # | Fitur | Deskripsi |
|---|-------|-----------|
| M1 | Autentikasi | Register, login, logout, forgot password |
| M2 | Dashboard CMS | Panel admin untuk kelola portfolio |
| M3 | Upload Portfolio Item | Upload media + judul + deskripsi + tags |
| M4 | Gallery View | Tampilan grid portfolio publik |
| M5 | Detail View | Halaman detail per item portfolio |
| M6 | Responsive Design | Mobile-first, semua device |
| M7 | SEO Dasar | Meta title, description, OG tags |

### Should Have
| # | Fitur | Deskripsi |
|---|-------|-----------|
| S1 | Custom Domain | User bisa pakai domain sendiri |
| S2 | Analytics | View count, click tracking |
| S3 | Contact Form | Form kontak di portfolio |
| S4 | Social Sharing | Tombol share ke social media |
| S5 | Reorder Items | Drag & drop urutan portfolio |

### Could Have
| # | Fitur | Deskripsi |
|---|-------|-----------|
| C1 | Template Pilihan | 3-5 template layout |
| C2 | Watermark | Watermark otomatis pada gambar |
| C3 | Export PDF | Export portfolio ke PDF |

## 5. User Stories

### Autentikasi
- **US-01:** As a new user, I want to register with email/password, so that I can create my portfolio.
- **US-02:** As a user, I want to login with Google/GitHub, so that I don't need to remember another password.
- **US-03:** As a user, I want to reset my password via email, so that I can regain access if I forget.
- **US-04:** As a user, I want to logout securely, so that my account is protected on shared devices.

### Portfolio Management (CMS)
- **US-05:** As a user, I want to upload images/videos with title and description, so that I can showcase my work.
- **US-06:** As a user, I want to add tags and categories to my items, so that visitors can filter my portfolio.
- **US-07:** As a user, I want to edit or delete portfolio items, so that I can keep my portfolio up-to-date.
- **US-08:** As a user, I want to reorder my portfolio items, so that I can highlight my best work first.
- **US-09:** As a user, I want to set items as draft or published, so that I can prepare content before going live.

### Portfolio Display (Public)
- **US-10:** As a visitor, I want to view a gallery of portfolio items, so that I can browse the creator's work.
- **US-11:** As a visitor, I want to click an item to see details, so that I can learn more about it.
- **US-12:** As a visitor, I want to filter by category/tag, so that I can find relevant work.
- **US-13:** As a visitor, I want to contact the creator, so that I can inquire about their services.

### Dashboard & Settings
- **US-14:** As a user, I want to customize my profile (name, bio, avatar, social links), so that visitors know about me.
- **US-15:** As a user, I want to choose a theme (light/dark), so that my portfolio matches my style.
- **US-16:** As a user, I want to see basic analytics (views), so that I know how my portfolio performs.

## 6. User Journey

### Journey 1: New User → Published Portfolio
1. User visits landing page
2. User clicks "Get Started" → Register page
3. User fills registration form (email, password, name)
4. User receives verification email → clicks link
5. User redirected to dashboard (empty state)
6. User clicks "Add Portfolio Item"
7. User uploads media, fills title, description, tags
8. User clicks "Publish"
9. User views public portfolio URL
10. User shares URL on social media

### Journey 2: Visitor → Contact Creator
1. Visitor opens portfolio URL
2. Visitor browses gallery (filter by tag)
3. Visitor clicks item → detail page
4. Visitor clicks "Contact" → fills form
5. Creator receives email notification

## 7. Acceptance Criteria (Given-When-Then)

### AC-01: Registrasi
- **Given** user is on registration page
- **When** user fills valid email, password (min 8 chars), and name
- **Then** account is created, verification email sent, user redirected to dashboard

### AC-02: Upload Portfolio Item
- **Given** user is logged in and on dashboard
- **When** user uploads an image (max 10MB, formats: jpg, png, webp, gif) and fills required fields
- **Then** item is saved as draft, preview shown, user can publish

### AC-03: Gallery View
- **Given** visitor opens public portfolio URL
- **When** page loads
- **Then** gallery displays published items in grid, responsive, with lazy loading

### AC-04: Filter by Tag
- **Given** visitor is on gallery page
- **When** visitor clicks a tag filter
- **Then** gallery shows only items with that tag, URL updates with query param

### AC-05: Contact Form
- **Given** visitor is on portfolio page
- **When** visitor fills and submits contact form
- **Then** email sent to creator, success message shown, form cleared

## 8. Metrik Keberhasilan (KPI)
- Time-to-publish: < 5 menit dari registrasi
- Upload success rate: > 99%
- Page load time: < 3 detik (LCP)
- Mobile usability score: > 90 (Lighthouse)
- User retention (7-day): > 40%

## 9. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|--------|--------|----------|
| Upload file besar memperlambat | UX buruk | Compress & resize otomatis, max 10MB |
| Spam contact form | Email flooding | Rate limiting, CAPTCHA |
| Content tidak pantas | Reputasi | Report button, moderasi manual |
| Storage cost naik | Biaya | Quota per user, compress gambar |

## 10. Asumsi
- User memiliki koneksi internet stabil
- User memiliki file media dalam format umum (jpg, png, mp4)
- Platform akan di-host di cloud (Vercel/AWS)
- V1 hanya mendukung bahasa Indonesia dan Inggris (UI)