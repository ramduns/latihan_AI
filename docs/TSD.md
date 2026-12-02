# TSD — Technical Specification Document
# Website Portfolio dengan CMS

> **Proyek:** Portfolio Website & CMS  
> **Folder Target:** `/Users/ramdan.agung/Documents/2026/Latihan AI`  
> **Dokumen Acuan:** [PRD.md](./PRD.md) & [FSD.md](./FSD.md)  
> **Tech Stack:** Frontend Vue.js 3 (Vite + TypeScript), Backend Node.js (Express + TypeScript), Database PostgreSQL  
> **Model Produk:** Multi-user (`/<username>` & `/<username>/<slug>`)

---

## 1. Arsitektur Sistem & Struktur Folder

Sistem menggunakan arsitektur **decoupled client-server** dalam satu monorepo:
- **`backend/`** — REST API Node.js + TypeScript, PostgreSQL migrations, validasi, autentikasi, upload media, dan unit/integration tests.
- **`frontend/`** — SPA Vue.js 3 + Vite + TypeScript + Pinia + Vue Router (dikembangkan bersama UI Engineer).

```text
Latihan AI/
├── docs/
│   ├── PRD.md
│   ├── FSD.md
│   ├── TASKS.md
│   └── TSD.md
├── backend/
│   ├── migrations/
│   │   ├── 001_initial_schema.up.sql
│   │   └── 001_initial_schema.down.sql
│   ├── src/
│   │   ├── config/          # Env loader & constants (reserved usernames, limits)
│   │   ├── db/              # PostgreSQL pool & transaction helper
│   │   ├── middleware/      # Auth (JWT), RBAC, rate limiter, error handler, upload
│   │   ├── repositories/    # Data access layer (parameterized SQL)
│   │   ├── services/        # Business logic, storage, email, sanitizer, magic-bytes
│   │   ├── routes/          # Express routers & Zod request validation
│   │   ├── types/           # Shared TypeScript interfaces & DTOs
│   │   ├── app.ts           # Express app factory (testable)
│   │   └── server.ts        # HTTP entrypoint
│   ├── tests/               # Unit & integration tests (Vitest + Supertest + pg-mem)
│   ├── package.json
│   └── tsconfig.json
└── frontend/                # (Disiapkan bersama UI Engineer)
```

---

## 2. Pemisahan Lapisan Backend (Layered Architecture)

1. **Routes / Controllers (`src/routes/`)**:
   - Parsing HTTP request, validasi skema input menggunakan **Zod**, memanggil service, dan mengembalikan respons JSON terstandar.
2. **Middleware (`src/middleware/`)**:
   - `authenticate`: Memverifikasi Bearer Access Token (JWT) dan melampirkan `req.user`.
   - `requireRole`: Memeriksa peran (`creator`, `admin`).
   - `rateLimiter`: Pembatasan request per IP/email (auth & contact form).
   - `errorHandler`: Menangkap error dan memformat respons tanpa membocorkan stack trace di produksi.
3. **Services / Domain (`src/services/`)**:
   - Logika bisnis, transaksi atomik (`withTransaction`), hashing password (`bcryptjs` cost 12), validasi *magic bytes* file upload, sanitasi HTML/Markdown (`sanitize-html`), dan pencatatan `audit_logs`.
   - Abstraksi `StorageProvider` (`LocalStorageProvider` untuk dev lokal, siap ditukar ke `S3StorageProvider` untuk produksi) & `EmailProvider` (`ConsoleEmailProvider` untuk dev, siap ditukar ke SMTP/API).
4. **Repositories (`src/repositories/`)**:
   - Seluruh query menggunakan **parameterized SQL** (`$1, $2, ...`) untuk mencegah SQL Injection dan menghindari N+1 query.

---

## 3. Skema Database PostgreSQL

### Tabel Utama
1. **`users`**:
   - `id` (UUID PK), `email` (VARCHAR 255 UNIQUE NOT NULL), `password_hash` (TEXT, nullable untuk OAuth), `full_name` (VARCHAR 100 NOT NULL), `username` (VARCHAR 30 UNIQUE, nullable saat baru OAuth sebelum onboarding), `display_name` (VARCHAR 80), `headline` (VARCHAR 120), `bio` (TEXT), `avatar_url` (TEXT), `social_links` (JSONB DEFAULT `'{}'`), `theme` (VARCHAR 10 DEFAULT `'light'` CHECK `theme IN ('light', 'dark')`), `role` (VARCHAR 20 DEFAULT `'creator'` CHECK `role IN ('creator', 'admin')`), `status` (VARCHAR 20 DEFAULT `'active'` CHECK `status IN ('active', 'suspended')`), `email_verified` (BOOLEAN DEFAULT FALSE), `storage_used_bytes` (BIGINT DEFAULT 0), `created_at`, `updated_at`.
2. **`oauth_accounts`**:
   - `id` (UUID PK), `user_id` (UUID FK → `users.id` ON DELETE CASCADE), `provider` (`'google' | 'github'`), `provider_user_id` (VARCHAR 255), UNIQUE(`provider`, `provider_user_id`).
3. **`auth_tokens`**:
   - `id` (UUID PK), `user_id` (UUID FK → `users.id` ON DELETE CASCADE), `token_hash` (VARCHAR 128 UNIQUE NOT NULL), `type` (`'email_verify' | 'password_reset' | 'refresh'`), `expires_at` (TIMESTAMPTZ NOT NULL), `used_at` (TIMESTAMPTZ), `created_at`.
4. **`portfolio_items`**:
   - `id` (UUID PK), `user_id` (UUID FK → `users.id` ON DELETE CASCADE), `title` (VARCHAR 120 NOT NULL), `slug` (VARCHAR 140 NOT NULL), `summary` (VARCHAR 300), `description` (TEXT NOT NULL), `category` (VARCHAR 50 NOT NULL), `project_url` (VARCHAR 500), `status` (VARCHAR 20 DEFAULT `'draft'` CHECK `status IN ('draft', 'published')`), `display_order` (INTEGER NOT NULL DEFAULT 0), `published_at` (TIMESTAMPTZ), `created_at`, `updated_at`.
   - UNIQUE(`user_id`, `slug`).
   - Index: `(user_id, status, display_order)`, `(user_id, category)`.
5. **`media_assets`**:
   - `id` (UUID PK), `portfolio_item_id` (UUID FK → `portfolio_items.id` ON DELETE CASCADE), `user_id` (UUID FK → `users.id` ON DELETE CASCADE), `media_type` (`'image' | 'video'`), `is_primary` (BOOLEAN DEFAULT FALSE), `storage_key` (TEXT NOT NULL), `url` (TEXT NOT NULL), `mime_type` (VARCHAR 100 NOT NULL), `size_bytes` (BIGINT NOT NULL), `display_order` (INTEGER DEFAULT 0), `created_at`.
6. **`tags` & `portfolio_item_tags`**:
   - `tags`: `id` (UUID PK), `name` (VARCHAR 30 UNIQUE NOT NULL), `slug` (VARCHAR 35 UNIQUE NOT NULL).
   - `portfolio_item_tags`: `portfolio_item_id` (FK), `tag_id` (FK), PK(`portfolio_item_id`, `tag_id`).
7. **`contact_messages`**:
   - `id` (UUID PK), `recipient_user_id` (UUID FK → `users.id` ON DELETE CASCADE), `sender_name` (VARCHAR 100 NOT NULL), `sender_email` (VARCHAR 255 NOT NULL), `subject` (VARCHAR 150 NOT NULL), `message` (TEXT NOT NULL), `is_read` (BOOLEAN DEFAULT FALSE), `created_at`.
8. **`analytics_events`**:
   - `id` (UUID PK), `creator_user_id` (UUID FK → `users.id` ON DELETE CASCADE), `portfolio_item_id` (UUID FK → `portfolio_items.id` ON DELETE SET NULL), `event_type` (`'profile_view' | 'item_view' | 'project_click'`), `visitor_hash` (VARCHAR 64 NOT NULL — SHA-256 IP + UA + daily salt), `created_at`.
   - Index: `(creator_user_id, created_at)`, `(portfolio_item_id, event_type)`.
9. **`audit_logs`**:
   - `id` (UUID PK), `actor_user_id` (UUID FK → `users.id` ON DELETE SET NULL), `action` (VARCHAR 100 NOT NULL), `target_type` (VARCHAR 50), `target_id` (VARCHAR 100), `ip_address` (VARCHAR 45), `metadata` (JSONB DEFAULT `'{}'`), `created_at`.

### Kebijakan Migrasi
- Setiap perubahan skema ditulis dalam pasangan `.up.sql` dan `.down.sql` yang idempoten dan dapat di-rollback.

---

## 4. Kontrak REST API (`/api/v1`)

### Format Error Terstandar
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input tidak valid.",
    "details": [{ "field": "title", "message": "Judul karya harus antara 3–120 karakter." }]
  }
}
```

### Daftar Endpoint

#### A. Autentikasi (`/api/v1/auth`)
| Method | Path | Akses | Deskripsi |
|---|---|---|---|
| POST | `/auth/register` | Public | Registrasi akun baru, kirim token verifikasi 24 jam |
| POST | `/auth/verify-email` | Public | Verifikasi email via token sekali pakai |
| POST | `/auth/login` | Public | Login email/password (rate limit 5x/15 mnt), return access + refresh token |
| POST | `/auth/refresh` | Public | Tukar refresh token dengan access token baru (rotasi token) |
| POST | `/auth/logout` | Auth | Cabut refresh token aktif |
| POST | `/auth/forgot-password` | Public | Kirim token reset password 1 jam (respons generik) |
| POST | `/auth/reset-password` | Public | Reset password dengan token sekali pakai |
| GET | `/auth/oauth/:provider` | Public | Redirect OAuth Google/GitHub |
| GET | `/auth/oauth/:provider/callback` | Public | Callback OAuth & buat/login akun |

#### B. Profil & Pengaturan CMS (`/api/v1/profile`)
| Method | Path | Akses | Deskripsi |
|---|---|---|---|
| GET | `/profile/me` | Auth | Ambil profil kreator yang login + penggunaan kuota storage |
| PATCH | `/profile/me` | Auth | Update `username` (cek unik & reserved words), `display_name`, `headline`, `bio`, `social_links`, `theme` |
| POST | `/profile/me/avatar` | Auth | Upload avatar (JPG/PNG/WebP maks. 2MB, validasi magic bytes) |

#### C. Manajemen Portfolio CMS (`/api/v1/cms/items`)
| Method | Path | Akses | Deskripsi |
|---|---|---|---|
| GET | `/cms/items` | Auth | Daftar karya milik sendiri (filter `status`, `q`, `page`, `limit`) |
| POST | `/cms/items` | Auth | Buat item portfolio baru (auto-slug unik, sanitasi deskripsi) |
| GET | `/cms/items/:id` | Auth (Owner) | Detail item milik sendiri |
| PATCH | `/cms/items/:id` | Auth (Owner) | Update item / toggle `draft` ↔ `published` (wajib ada >=1 media untuk publish) |
| DELETE | `/cms/items/:id` | Auth (Owner) | Hapus item + bersihkan media & kurangi `storage_used_bytes` |
| PUT | `/cms/items/reorder` | Auth (Owner) | Simpan urutan `display_order` hasil drag-and-drop |
| POST | `/cms/items/:id/media` | Auth (Owner) | Upload media utama/pendukung (cek magic bytes, maks 10MB img / 50MB vid, kuota 500MB) |
| DELETE | `/cms/items/:id/media/:mediaId` | Auth (Owner) | Hapus media spesifik dari item |

#### D. Pesan Kontak & Analitik CMS (`/api/v1/cms`)
| Method | Path | Akses | Deskripsi |
|---|---|---|---|
| GET | `/cms/messages` | Auth | Daftar pesan masuk milik kreator |
| PATCH | `/cms/messages/:id/read` | Auth (Owner) | Tandai pesan sudah dibaca |
| GET | `/cms/analytics` | Auth | Ringkasan views 30 hari, total views, dan top items |

#### E. Portfolio Publik (`/api/v1/public`)
| Method | Path | Akses | Deskripsi |
|---|---|---|---|
| GET | `/public/creators/:username` | Public | Profil kreator + daftar karya `published` (filter `category`, `tag`, `q`) + daftar kategori/tag tersedia |
| GET | `/public/creators/:username/items/:slug` | Public | Detail karya `published` + galeri media + metadata SEO/OG (`404` jika masih `draft`) |
| POST | `/public/creators/:username/contact` | Public | Kirim pesan kontak (honeypot + rate limit 3x/10 mnt/IP + notifikasi email) |
| POST | `/public/analytics/track` | Public | Catat event view/click (dedup visitor hash harian, abaikan bot dasar) |

#### F. Admin (`/api/v1/admin`)
| Method | Path | Akses | Deskripsi |
|---|---|---|---|
| GET | `/admin/users` | Admin | Daftar pengguna & status |
| PATCH | `/admin/users/:id/status` | Admin | Suspend / aktifkan akun |
| PATCH | `/admin/items/:id/unpublish` | Admin | Moderasi / unpublish karya pelanggar |

---

## 5. Keamanan & Reliabilitas

- **Ownership (ABAC):** Setiap query mutasi/baca CMS menyertakan `WHERE id = $1 AND user_id = $2` (atau verifikasi `item.user_id === req.user.id` → `403 Forbidden` jika bukan pemilik).
- **Validasi Upload (Magic Bytes):** Memeriksa signature byte awal file (`FFD8FF` untuk JPEG, `89504E47` untuk PNG, `47494638` untuk GIF, `52494646...57454250` untuk WebP, `ftyp` untuk MP4, `1A45DFA3` untuk WebM). Ekstensi `.svg` dan executable ditolak keras (`400 Bad Request`).
- **Sanitasi XSS:** Deskripsi karya dan bio disanitasi di server sebelum disimpan/dikembalikan menggunakan `sanitize-html` dengan whitelist tag aman.
- **Proteksi Quota Storage:** Transaksi upload memeriksa `storage_used_bytes + file.size <= 524_288_000` (500 MB per kreator); tolak dengan `413 Payload Too Large` jika penuh.
- **Konfigurasi Rahasia:** Seluruh secret (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL`, `SMTP_*`, `S3_*`) dibaca dari environment variables tanpa nilai default hardcoded di produksi.

---

## 6. Arsitektur Frontend Vue.js (Referensi Integrasi)

- **State Management (Pinia):**
  - `useAuthStore`: Menyimpan user session, access token di memory, dan alur refresh token otomatis.
  - `usePortfolioStore`: State daftar karya CMS, drag-and-drop reorder optimistic update dengan rollback jika gagal, dan status upload.
  - `useThemeStore`: Menerapkan class `dark` / `light` pada root elemen sesuai pengaturan kreator.
- **Routing (Vue Router):**
  - Rute CMS terproteksi navigation guard (`meta: { requiresAuth: true }`).
  - Rute publik dinamis `/:username` dan `/:username/:slug` dengan pembaruan `<title>` dan `<meta>` dinamis untuk SEO & Open Graph.
