# DESIGN — Sistem Desain & Arsitektur UI (Portfolio Website & CMS)

> **Proyek:** Portfolio Website & CMS  
> **Folder Target:** `/Users/ramdan.agung/Documents/2026/Latihan AI`  
> **Dokumen Acuan:** [PRD.md](./PRD.md), [FSD.md](./FSD.md), [TASKS.md](./TASKS.md)  
> **Status:** Draft untuk Persetujuan Pengguna  
> **Tech Stack UI:** Vue.js 3 (Composition API + TypeScript), CSS Variables (Design Tokens)  
> **Prototipe Interaktif:** [mockup.html](./mockup.html)

---

## 1. Prinsip Desain & Arah Estetika

1. **Karya Sebagai Fokus Utama (*Content-First*):** Antarmuka portfolio publik menggunakan *whitespace* yang lega, tipografi editorial yang tegas, dan krom UI minimal agar gambar/video karya kreator menjadi pusat perhatian.
2. **CMS yang Cepat & Tanpa Gesekan:** Dashboard kreator dirancang seperti *workspace* modern—ringkas, dengan aksi cepat (Publish/Draft toggle, Drag & Drop reorder, Live Preview) untuk mencapai target *Time-to-Publish* `< 5 menit`.
3. **Tema Ganda Bawaan (Light & Dark Mode):** Mendukung tema `light` (default) dan `dark` melalui CSS Custom Properties sehingga halaman publik dan CMS konsisten serta memenuhi rasio kontras **WCAG 2.1 AA** (`>= 4.5:1` teks normal, `>= 3:1` teks besar/ikon UI).
4. **Mobile-First & Bebas CLS:** Seluruh grid dan media menggunakan `aspect-ratio` eksplisit untuk mencegah *Cumulative Layout Shift* (`CLS < 0.1`).

---

## 2. Design Tokens

Seluruh token didefinisikan sebagai CSS Custom Properties pada `:root` (Light) dan `[data-theme="dark"]` (Dark). Tidak diperbolehkan menggunakan *magic values* warna, font, atau jarak di luar token ini.

### 2.1 Palet Warna Semantik

| Token | Light Mode | Dark Mode | Penggunaan |
|---|---|---|---|
| `--bg-canvas` | `#F8FAFC` | `#0B0F17` | Latar belakang utama halaman |
| `--bg-surface` | `#FFFFFF` | `#131A26` | Kartu, modal, panel CMS, form |
| `--bg-surface-subtle` | `#F1F5F9` | `#1C2536` | Input field, skeleton, hover row, badge netral |
| `--bg-overlay` | `rgba(15, 23, 42, 0.6)` | `rgba(2, 6, 23, 0.78)` | Backdrop modal & lightbox |
| `--text-primary` | `#0F172A` | `#F1F5F9` | Judul, teks utama (kontras > 14:1) |
| `--text-secondary` | `#475569` | `#94A3B8` | Subjudul, metadata, label (kontras > 6:1) |
| `--text-muted` | `#64748B` | `#64748B` | Placeholder, timestamp (kontras >= 4.5:1) |
| `--text-inverse` | `#FFFFFF` | `#0F172A` | Teks di atas warna aksen |
| `--border-default` | `#E2E8F0` | `#263248` | Garis batas kartu, input, tabel |
| `--border-strong` | `#CBD5E1` | `#3B4C6B` | Border hover & divider penekanan |
| `--primary` | `#4F46E5` | `#6366F1` | Tombol utama (CTA), link aktif, fokus |
| `--primary-hover` | `#4338CA` | `#818CF8` | State hover tombol primary |
| `--primary-subtle` | `#EEF2FF` | `rgba(99, 102, 241, 0.16)` | Background pill aktif / highlight |
| `--success` | `#047857` | `#34D399` | Status `Published`, toast sukses |
| `--success-subtle` | `#ECFDF5` | `rgba(52, 211, 153, 0.14)` | Badge `Published` |
| `--warning` | `#B45309` | `#FBBF24` | Status `Draft`, peringatan kuota |
| `--warning-subtle` | `#FFFBEB` | `rgba(251, 191, 36, 0.14)` | Badge `Draft` |
| `--danger` | `#DC2626` | `#F87171` | Error validasi, tombol Hapus |
| `--danger-subtle` | `#FEF2F2` | `rgba(248, 113, 113, 0.14)` | Alert error, banner gagal |
| `--focus-ring` | `0 0 0 3px rgba(79, 70, 229, 0.35)` | `0 0 0 3px rgba(129, 140, 248, 0.45)` | Indikator `focus-visible` keyboard |

### 2.2 Tipografi

- **Font Sans (UI & Body):** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Font Display (Judul Portfolio Publik):** `'Plus Jakarta Sans', 'Inter', sans-serif`
- **Font Mono (Slug, URL, Kode):** `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace`

| Token Skala | Ukuran / Line-Height | Weight | Penggunaan |
|---|---|---|---|
| `--text-display` | `clamp(1.75rem, 3vw, 2.5rem)` / `1.2` | `700` | Nama kreator / judul karya di Detail View |
| `--text-h1` | `1.5rem` (24px) / `1.3` | `700` | Judul halaman Dashboard CMS & Auth |
| `--text-h2` | `1.25rem` (20px) / `1.35` | `600` | Judul section (Kontak, Karya, Pengaturan) |
| `--text-h3` | `1.0625rem` (17px) / `1.4` | `600` | Judul kartu karya |
| `--text-body` | `0.9375rem` (15px) / `1.6` | `400` | Teks paragraf, deskripsi, form input |
| `--text-sm` | `0.8125rem` (13px) / `1.5` | `400` / `500` | Helper text, metadata, badge, tombol kecil |
| `--text-xs` | `0.75rem` (12px) / `1.4` | `500` | Pesan error field, label micro |

### 2.3 Spacing, Radius, Elevasi & Z-Index

- **Skala Spacing (basis 4px):** `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 20px`, `--space-6: 24px`, `--space-8: 32px`, `--space-12: 48px`, `--space-16: 64px`.
- **Border Radius:** `--radius-sm: 6px` (badge/tag), `--radius-md: 10px` (input, tombol), `--radius-lg: 14px` (kartu), `--radius-xl: 20px` (modal/panel), `--radius-full: 9999px` (avatar, pill).
- **Elevasi (Shadow):**
  - `--shadow-sm`: `0 1px 2px rgba(15, 23, 42, 0.06)`
  - `--shadow-md`: `0 6px 16px -4px rgba(15, 23, 42, 0.08)`
  - `--shadow-lg`: `0 20px 40px -12px rgba(15, 23, 42, 0.16)`
- **Z-Index Layers:** `--z-base: 1`, `--z-sticky: 20` (navbar/filter), `--z-dropdown: 30`, `--z-modal: 50`, `--z-toast: 60`.

---

## 3. Arsitektur Informasi & Tata Letak Responsif

### 3.1 Breakpoints
- **Mobile (`< 640px`):** 1 kolom galeri, navigasi CMS menggunakan *bottom/drawer menu*, tombol aksi penuh (*full-width*).
- **Tablet (`640px – 1023px`):** 2 kolom galeri, sidebar CMS dapat diciutkan (*collapsible*).
- **Desktop (`>= 1024px`):** 3 kolom galeri (`max-width: 1200px` centered), Dashboard CMS dengan sidebar tetap (`240px`) + area kerja utama.

### 3.2 Peta Rute & Layar (Sesuai FSD)

| Area | Rute | Tujuan Utama |
|---|---|---|
| **Autentikasi** | `/register`, `/login`, `/forgot-password`, `/reset-password` | Registrasi, login email/OAuth (Google & GitHub), verifikasi email, reset password |
| **CMS Dashboard** | `/dashboard` | Metrik ringkas (Published/Draft, Views 30 hari, Pesan belum dibaca), daftar karya + filter/cari + **Drag & Drop Reorder**, toggle status, hapus |
| **CMS Editor** | `/dashboard/items/new`, `/dashboard/items/:id/edit` | Upload media utama + galeri (maks. 10 file) dengan progress bar & preview, auto-slug, kategori, tags (maks. 10), Markdown/text editor, simpan Draft / Publish |
| **CMS Pesan & Pengaturan** | `/dashboard/messages`, `/dashboard/settings` | Kotak masuk pesan Contact Form + pengaturan `username`, `display_name`, `headline`, `bio`, `avatar`, `social_links`, tema `light`/`dark` |
| **Portfolio Publik (Gallery)** | `/<username>` | Header profil kreator, filter bar kategori & tag (tersinkron dengan `?category=...&tag=...`), grid karya `published` 3/2/1 kolom, dan section **Contact Form** (`#contact`) |
| **Portfolio Publik (Detail)** | `/<username>/<slug>` | Lightbox gambar / video player, galeri pendukung, deskripsi ter-sanitasi, tautan `project_url`, tombol **Bagikan** (Salin Link, LinkedIn, X) |
| **Fallback** | `404` | Halaman `404 Not Found` ramah untuk username tidak ditemukan atau item berstatus `draft` |

---

## 4. Matriks State Antarmuka (UI States)

Setiap komponen dan halaman wajib mengimplementasikan seluruh state berikut sebelum serah terima:

| State | Perilaku & Standar Visual |
|---|---|
| `default` | Tampilan standar sesuai token tema aktif (`light` atau `dark`). |
| `hover` | Perubahan background/border halus (`transition: 150ms ease`), terbungkus `@media (hover: hover)` agar tidak lengket di perangkat sentuh. |
| `focus-visible` | Wajib menampilkan `--focus-ring` (`outline: none; box-shadow: var(--focus-ring)`) saat navigasi keyboard. |
| `active` | Skala mikro `transform: scale(0.98)` pada tombol (dinonaktifkan jika `prefers-reduced-motion: reduce`). |
| `disabled` | `opacity: 0.55`, `cursor: not-allowed`, atribut `disabled` / `aria-disabled="true"`. |
| `loading / skeleton` | Skeleton shimmer beranimasi halus dengan dimensi sama persis seperti kartu/metrik asli (mencegah CLS). Upload media menampilkan progress bar persentase. |
| `empty state` | Ilustrasi/ikon netral + pesan jelas + tombol CTA: *"Belum ada karya. Tambah Karya Pertama"* (CMS) atau *"Belum ada karya yang dipublikasikan."* (Publik). |
| `partial / teks panjang` | Judul kartu publik maksimal 2 baris (`line-clamp: 2`), teks bio/deskripsi melakukan *word-wrap* (`overflow-wrap: anywhere`) tanpa merusak grid. |
| `validation error` | Border input berubah `--danger`, pesan error spesifik di bawah field (`role="alert"`, `aria-describedby`), sesuai tabel pesan error di `FSD.md`. |
| `network / server error` | Banner alert dengan tombol **"Coba Lagi"**; saat upload gagal/timeout, seluruh input teks form **tidak boleh terhapus**. Rate limit `429` dan kuota `413` menampilkan instruksi yang jelas. |
| `success / toast` | Toast non-intrusif di kanan-bawah (desktop) / atas (mobile) dengan `aria-live="polite"`, otomatis hilang dalam 4 detik (atau bisa ditutup manual). |

---

## 5. Standar Aksesibilitas (WCAG 2.1 AA)

1. **HTML Semantik:** Gunakan `<header>`, `<nav>`, `<main>`, `<article>`, `<section>`, `<button type="button|submit">`, dan `<label for="...">` yang terasosiasi eksplisit dengan `<input>`.
2. **Navigasi Keyboard Penuh:**
   - Seluruh alur (filter galeri, buka detail, bagikan, isi contact form, tambah karya, reorder item) dapat diakses via `Tab`, `Shift+Tab`, `Enter`, `Space`, dan `Escape`.
   - **Drag & Drop Reorder Aksesibel:** Selain drag mouse/touch, setiap baris item di CMS menyediakan tombol **Naik / Turun** (`aria-label="Pindahkan [Judul] ke atas/bawah"`) agar pengguna keyboard tetap dapat mengurutkan karya.
3. **Manajemen Fokus Modal & Lightbox:** Mengunci fokus (*focus trap*) saat modal konfirmasi hapus atau lightbox terbuka, menutup dengan `Escape`, dan mengembalikan fokus ke tombol pemicu saat ditutup.
4. **Reduced Motion:** Wajib membungkus transisi/animasi dengan `@media (prefers-reduced-motion: reduce)`.

---

## 6. Arsitektur Komponen Vue.js & Kontrak Integrasi (untuk Software Engineer)

Struktur folder frontend Vue.js yang direkomendasikan di `/frontend/src/`:

```text
src/
├── assets/tokens.css          # CSS Custom Properties (Light & Dark)
├── components/
│   ├── ui/                    # Komponen dasar reusable (BaseButton, BaseInput, BaseModal, BaseToast, BaseSkeleton, ThemeToggle)
│   ├── auth/                  # AuthCard, OAuthButtons
│   ├── cms/                   # MetricCard, PortfolioItemRow (drag + keyboard reorder), MediaUploader, TagInput, MarkdownEditor
│   └── public/                # CreatorHeader, CategoryFilterBar, PortfolioCard, MediaViewer (Lightbox/Video), ShareButtons, ContactForm
├── layouts/                   # AuthLayout, CmsLayout, PublicPortfolioLayout
├── views/                     # Halaman sesuai peta rute
├── composables/               # useTheme, useToast, useUpload (tanpa logika bisnis backend)
└── router/                    # Definisi rute & guard autentikasi
```

### Kontrak Props & Events Utama

1. **`MediaUploader.vue`**
   - Props: `modelValue: MediaFile[]`, `maxFiles: number` (default `10`), `maxImageMb: number` (`10`), `maxVideoMb: number` (`50`), `uploadProgress: number`, `error: string | null`
   - Emits: `@select-files(File[])`, `@remove-file(id: string)`, `@retry-upload()`
2. **`PortfolioItemList.vue` (CMS Reorder)**
   - Props: `items: PortfolioItemSummary[]`, `loading: boolean`
   - Emits: `@reorder(orderedIds: string[])`, `@toggle-status(id: string, nextStatus: 'draft' | 'published')`, `@delete(id: string)`
3. **`CategoryFilterBar.vue` (Publik)**
   - Props: `categories: string[]`, `tags: string[]`, `activeCategory: string | null`, `activeTag: string | null`
   - Emits: `@update:filter({ category: string | null, tag: string | null })`
4. **`ContactForm.vue` (Publik)**
   - Props: `submitting: boolean`, `serverError: string | null`, `rateLimitedUntil: number | null`
   - Emits: `@submit({ sender_name, sender_email, subject, message, honeypot })`
5. **`ShareButtons.vue` (Detail Publik)**
   - Props: `title: string`, `canonicalUrl: string`
   - Perilaku internal: menyalin URL ke clipboard + memicu toast `"Tautan disalin"`, serta membuka share intent LinkedIn/X di tab baru (`rel="noopener noreferrer"`).

---

## Addendum: Premium Color Composition & Running Text (v1.1)

**Palet:** ink `#14102B` (teks) + violet `#7C3AED` → magenta `#C026D3` (primary), aksen cyan `#22D3EE` → mint `#34D399`, highlight amber `#FBBF24`. Latar Light `#F6F5FF`, Dark `#0A0814`. Semua token ada di `frontend/src/assets/tokens.css` (`--grad-primary`, `--grad-accent`, `--grad-text`, `--grad-aurora`, `--link`, `--link-hover`, `--glow-*`).

**Tombol (`BaseButton`)**: varian `primary` (gradien violet→magenta, teks putih ≥ 4.7:1), `accent` (cyan→mint, teks ink ≥ 10:1), `secondary`, `ghost`, `danger`; ukuran `sm | md | lg`; prop baru `to` merender tautan router (`<a>`) menggantikan pola `<a><button></button></a>` yang tidak valid. Hover: gradien bergeser + naik 1px + glow; focus-visible: ring ganda 2px/4px; disabled: opacity 0.55.

**Tautan**: `--link` `#6D28D9` (Light, 7:1) / `#B79CFF` (Dark); hover ke magenta `#A21CAF` / `#F0ABFC` + garis bawah.

**Running text (`components/ui/Marquee.vue`)**: props `items: string[]`, `duration` (detik, default 40), `reverse`, `variant: 'solid' | 'outline' | 'chips'`, `label`. Perilaku nyaman: pause saat hover/fokus, tombol Jeda/Putar (WCAG 2.2.2), daftar statis `sr-only` untuk pembaca layar (salinan visual `aria-hidden`), tepi memudar, `prefers-reduced-motion` → daftar statis yang membungkus tanpa animasi.
