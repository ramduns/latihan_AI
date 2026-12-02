# TASKS — Pemecahan Pekerjaan Squad (v1)

> **Proyek:** Portfolio Website & CMS  
> **Folder Target:** `/Users/ramdan.agung/Documents/2026/Latihan AI`  
> **Dokumen Acuan:** [PRD.md](./PRD.md) & [FSD.md](./FSD.md)  
> **Tech Stack:** Vue.js (Frontend) + Node.js (Backend) + PostgreSQL (Database)

---

## Urutan & Ketergantungan Kerja

1. **UI Engineer** *(Desain UX/UI & Struktur Komponen Vue.js)* — paralel awal dengan perancangan skema DB/API oleh Software Engineer.
2. **Software Engineer** *(Skema PostgreSQL, Backend API Node.js, Integrasi Vue.js & Storage)* — menggunakan desain UI & kontrak API yang selaras dengan FSD.
3. **Security Engineer** *(Audit Keamanan: Auth, RBAC/Ownership, Upload File, XSS, Rate Limit, Secrets)* — setelah implementasi inti siap.
4. **Code Reviewer & QA** *(Review Kode & Pengujian Fungsional terhadap AC-01 s.d. AC-11)* — paralel/beriringan dengan Security Gate.
5. **DevOps Engineer** *(Docker/CI-CD, PostgreSQL, Object Storage, Environment & Rilis)* — setelah lulus Security & QA Gate.
6. **Technical Writer** *(Dokumentasi API, Panduan Setup & Penggunaan CMS)* — setelah fitur stabil.

---

## Pembagian Tugas per Role

### 1. UI Engineer
- Merancang wireframe / struktur halaman dan sistem desain (mendukung tema **Light & Dark mode**, mobile-first).
- Menyusun komponen UI **Vue.js** untuk:
  - Halaman Autentikasi (`/register`, `/login`, `/forgot-password`, `/reset-password`).
  - Dashboard CMS (`/dashboard`), form Upload/Edit Karya dengan preview & drag-and-drop reorder, serta Pengaturan Profil & Tema (`/dashboard/settings`).
  - Halaman Portfolio Publik: Gallery View (`/<username>`) dengan filter kategori/tag, Detail View (`/<username>/<slug>`) dengan tombol Social Sharing, dan Contact Form.
- Memastikan validasi form sisi client dan *empty/loading/error states* sesuai [FSD.md](./FSD.md).

### 2. Software Engineer
- Merancang skema database **PostgreSQL** (`users`, `portfolio_items`, `media_assets`, `tags`, `contact_messages`, `analytics_events`, `audit_logs`) beserta migrasi awal.
- Membangun REST API **Node.js** untuk:
  - Autentikasi (register, verifikasi email, login, OAuth Google/GitHub, reset password, logout, rate limit).
  - CRUD Portfolio Item + validasi file upload (*magic bytes*, batas ukuran 10MB gambar / 50MB video, object storage) + endpoint reorder (`display_order`).
  - Pengaturan Profil & Tema + validasi `username` unik & *reserved words*.
  - Endpoint Publik: Gallery, Detail, Contact Form (honeypot + rate limit + email notifikasi), dan pencatatan Analytics Dasar (views/clicks).
- Mengintegrasikan frontend **Vue.js** dengan backend **Node.js** serta meta SEO/OG tags dinamis.

### 3. Security Engineer
- Mengaudit implementasi autentikasi, hashing password (`bcrypt`/`argon2`), proteksi sesi/JWT, dan *rate limiting*.
- Memverifikasi *RBAC & ownership check* di seluruh endpoint CMS (mencegah IDOR antar-kreator).
- Mengaudit upload media (validasi *magic bytes*, pencegahan path traversal, isolasi storage) dan sanitasi HTML/Markdown (anti-XSS).
- Mengeluarkan keputusan **Lulus Keamanan** sebelum rilis.

### 4. Code Reviewer & QA
- Melakukan *code review* frontend Vue.js dan backend Node.js.
- Menyusun dan menjalankan test suite (unit/integration/E2E) mencakup **AC-01 s.d. AC-11** serta seluruh skenario gagal & *edge cases* di [FSD.md](./FSD.md).
- Mengeluarkan keputusan **Lulus** sebelum rilis.

### 5. DevOps Engineer
- Menyiapkan konfigurasi container/deployment, koneksi **PostgreSQL**, object storage media, dan environment variables tanpa hardcode secrets.
- Menyiapkan pipeline CI (lint, test, build) dan konfigurasi backup database otomatis.
- **Aktif:** GitHub Actions CI/CD ke VPS Traefik untuk slug `ramdan` — lihat [CICD-TASK-BRIEF.md](./CICD-TASK-BRIEF.md). Compose VPS sudah ada (commit `3c3f3ea`); yang belum: `.github/workflows/ci.yml` + `deploy.yml`, SSH deploy key, GitHub secrets/environment `production`, push ke `main` dan `Project1`, laporan Admin VPS.

### 6. Technical Writer
- Menyusun `README.md`, panduan instalasi lokal, dokumentasi API, dan panduan penggunaan CMS untuk kreator.
