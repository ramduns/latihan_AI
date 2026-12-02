# Task Brief — GitHub Actions CI/CD ke VPS Traefik

> **Proyek:** Portfolio Website & CMS  
> **Folder target:** `/Users/ramdan.agung/Documents/2026/Latihan AI`  
> **Repo:** https://github.com/ramduns/latihan_AI  
> **Slug peserta (final, valid `^[a-z0-9-]+$`):** `ramdan`  
> **VPS:** `187.124.141.133` · domain `kece.in` · user SSH `deployer` · port `22`  
> **Dokumen acuan:** brief pengguna (lampiran), [DEPLOY-VPS.md](./DEPLOY-VPS.md), `.env.example`, `docker-compose.yml`  
> **Pemilik implementasi:** DevOps Engineer  
> **Status slug:** disetujui — tidak perlu tanya ulang nama peserta.

---

## 1. Tujuan bisnis

Repo siap di-deploy ke VPS bersama berbasis Traefik lewat GitHub Actions, tanpa membocorkan secret ke Git atau chat, dan tanpa bentrok antar-peserta (tanpa `ports:` / `container_name:` di compose VPS).

**Hasil yang diharapkan**

1. CI jalan di setiap push/PR ke `main` (lint/typecheck/test/build yang ada + validasi Compose).
2. Workflow Deploy bisa dijalankan manual (dan otomatis hanya jika `vars.ENABLE_AUTO_DEPLOY == 'true'`).
3. Admin VPS menerima data pendaftaran: slug, URL repo, public key, daftar variabel `.env` (nama & kegunaan, tanpa nilai).

---

## 2. Pemetaan service (hasil analisa)

| Service | Peran | Stack | Port internal | Network VPS |
|---|---|---|---|---|
| `web` | Frontend publik | Vue 3 + Vite + TS, image nginx-unprivileged | 8080 | `default` + `traefik` |
| `cms` | Admin CMS | Image frontend yang sama; `ROOT_REDIRECT=/dashboard` | 8080 | `default` + `traefik` |
| `api` | Backend API | Node 22, Express, TypeScript | 4000 | `default` + `traefik` |
| `postgres` | Database | postgres:16-alpine | 5432 (internal) | `default` saja |

Tidak ada Redis, object storage terpisah, atau aplikasi CMS terpisah. Media di volume `uploads_data`.

**Domain**

- Web: `https://web-ramdan.kece.in`
- CMS: `https://cms-ramdan.kece.in`
- API: `https://api-ramdan.kece.in`

**Package manager:** npm (`package-lock.json` ada di `backend/` dan `frontend/`). Pakai `npm ci`.

**Script yang tersedia**

| Area | lint | typecheck | test | build |
|---|---|---|---|---|
| `backend/` | `npm run lint` | `npm run typecheck` | `npm run test` (vitest, pg-mem) | `npm run build` |
| `frontend/` | — (tidak ada) | `npm run typecheck` | — (tidak ada) | `npm run build` (`vue-tsc` + `vite build`) |

CI **wajib melewati** script yang tidak ada. Jangan gagal hanya karena frontend tidak punya `lint`/`test`.

**Env yang dibutuhkan di VPS** (lihat `.env.example`; jangan tulis nilai rahasia)

| Nama | Wajib | Kegunaan |
|---|---|---|
| `PESERTA` | ya (default `ramdan`) | Slug subdomain & prefix Traefik |
| `BASE_DOMAIN` | ya (default `kece.in`) | Domain dasar |
| `POSTGRES_USER` | default `portfolio` | User PostgreSQL |
| `POSTGRES_DB` | default `portfolio_cms` | Nama database |
| `POSTGRES_PASSWORD` | **wajib** | Password DB |
| `JWT_ACCESS_SECRET` | **wajib** (≥32 char acak) | Tanda tangan access token |
| `JWT_REFRESH_SECRET` | **wajib** (≥32 char acak) | Tanda tangan refresh token |
| `ANALYTICS_SALT` | **wajib** | Salt hash analytics |
| `EMAIL_LOG_BODY` | default `false` | Cetak tautan verifikasi ke log API (sementara, tanpa SMTP) |

Compose mengisi sendiri: `APP_URL`, `API_URL`, `CORS_ORIGINS`, `TRUST_PROXY`, `DATABASE_URL`, `VITE_API_BASE_URL` (build arg).

---

## 3. Kondisi saat ini vs gap

**Sudah ada (commit `3c3f3ea`, jangan dirombak kecuali melanggar aturan di bawah)**

- `docker-compose.yml` VPS: tanpa `ports:`, tanpa `container_name:`, tanpa `privileged`, tanpa `network_mode: host`, tanpa bind `/` atau docker.sock.
- Label Traefik di `web`/`cms`/`api`: enable, `docker.network=traefik`, router/service `${PESERTA}-<service>` (`ramdan-web` / `ramdan-cms` / `ramdan-api`), `Host(...)`, `websecure`, `letsencrypt`, port internal 8080/8080/4000.
- CORS: `https://web-ramdan.kece.in,https://cms-ramdan.kece.in`. `COOKIE_DOMAIN` **tidak** disetel (jangan ditambah).
- Dockerfile multi-stage + non-root + `.dockerignore` di backend dan frontend.
- `.env.example` lengkap tanpa nilai secret. `.gitignore` sudah memuat `.env`, `.env.*`, `!.env.example`.
- `docs/DEPLOY-VPS.md`.

**Belum ada (in-scope pekerjaan ini)**

- `.github/workflows/ci.yml`
- `.github/workflows/deploy.yml`
- SSH key Ed25519 deploy di `~/.ssh/ramdan_vps_deploy` (di luar repo)
- GitHub Actions Secrets + Environment `production`
- Guardrail Compose di CI
- Laporan data untuk Admin VPS (public key + daftar env)

**Catatan khusus**

- `docker-compose.local.yml` **sengaja** memakai `ports:` dan `container_name:` untuk development lokal. Guardrail CI hanya menolak file compose **VPS** (`docker-compose.yml`). Jangan gagalkan CI karena file lokal.
- CLI `gh` mungkin tidak ada di `PATH` default. Cari binary-nya atau pakai GitHub API dengan token dari vault OpenBot. Jangan tulis token ke git config, remote URL, file, atau chat.
- Frontend tidak punya `lint`/`test`. Backend tes memakai pg-mem, bukan PostgreSQL asli.

---

## 4. Ruang lingkup

**In-scope**

1. Rapikan Compose/Dockerfile hanya jika ada pelanggaran aturan VPS (cek dulu; saat ini sudah lolos).
- Tambah pola ignore kunci SSH di `.gitignore` (mis. `*.pem`, `id_ed25519*`, `*_vps_deploy`) tanpa menghapus aturan yang sudah ada.
2. Buat `.github/workflows/ci.yml` dan `deploy.yml` sesuai spesifikasi di bawah.
3. Generate SSH key deploy, set secrets GitHub jika memungkinkan, buat environment `production`.
4. Validasi lokal, commit, push ke `origin/main` **dan** `origin/Project1` (pola push pengguna sebelumnya).
5. Kembalikan laporan: status CI/CD & push, data Admin VPS, langkah peserta setelah terdaftar.

**Non-goals**

- Deploy aktual ke VPS dari mesin ini (ForceCommand di VPS; Admin harus daftar dulu).
- Menyalakan auto-deploy (`ENABLE_AUTO_DEPLOY`) tanpa permintaan.
- SMTP, OAuth, S3, load test.
- Set `COOKIE_DOMAIN=.kece.in`.
- Mengubah `docker-compose.local.yml` agar tanpa `ports:` (file itu untuk lokal).
- Menanam secret, private key, atau `.env` ke Git / chat / log workflow.
- Menimpa riwayat Git.

---

## 5. Spesifikasi workflow

### 5.1 `ci.yml`

- Trigger: `push` dan `pull_request` ke `main`, plus `workflow_call`.
- Install deterministik: `npm ci` di `backend/` dan `frontend/`.
- Jalankan yang **ada**: backend `lint`, `typecheck`, `test`, `build`; frontend `typecheck`, `build`.
- Validasi `docker compose -f docker-compose.yml config --quiet` dengan dummy env non-rahasia, contoh:
  - `POSTGRES_PASSWORD=ci-dummy-password`
  - `JWT_ACCESS_SECRET=ci-dummy-access-secret-32chars-min`
  - `JWT_REFRESH_SECRET=ci-dummy-refresh-secret-32chars-min`
  - `ANALYTICS_SALT=ci-dummy-analytics-salt`
  - `PESERTA=ramdan` · `BASE_DOMAIN=kece.in`
- Guardrail pada **`docker-compose.yml` saja**: gagal jika ada `ports:`, `container_name:`, `privileged: true`, `network_mode: host`.
- Jangan cetak nilai secret di log.

### 5.2 `deploy.yml`

- Trigger: `workflow_dispatch`; `push` ke `main` **hanya jika** `vars.ENABLE_AUTO_DEPLOY == 'true'`.
- Job `deploy` **wajib** `needs` job CI (`uses: ./.github/workflows/ci.yml`) dan `environment: production`.
- Validasi secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS` (`VPS_PORT` opsional, default `22`).
- Tulis key sementara di runner mode `600`.
- SSH: `ssh -i ~/.ssh/deploy_key -p "$VPS_PORT" -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=15 "${VPS_USER}@${VPS_HOST}"` — **tanpa perintah shell tambahan** (VPS memakai `ForceCommand`).
- Hapus key sementara pada `if: always()`.

### 5.3 SSH key & GitHub

- `ssh-keygen -t ed25519 -N "" -C "ramdan-deploy"` → `~/.ssh/ramdan_vps_deploy` (**di luar repo**).
- Jika bisa menulis ke GitHub (CLI/`gh`/API + token vault):
  - Secrets: `VPS_HOST=187.124.141.133`, `VPS_USER=deployer`, `VPS_PORT=22`, `VPS_SSH_KEY` (private key), `VPS_KNOWN_HOSTS` (hasil `ssh-keyscan -H 187.124.141.133`).
  - Tampilkan **fingerprint** known_hosts agar bisa dicocokkan Admin VPS. Jangan cetak private key.
  - Buat Environment `production` jika belum ada.
- Jika tidak berizin: daftar Secrets yang harus diisi di GitHub Web UI, **tanpa** mencetak private key.

---

## 6. Acceptance criteria

**AC-CI-01 — CI lengkap**  
Given workflow `ci.yml` di-push ke `main`, when GitHub Actions berjalan, then backend lint/typecheck/test/build dan frontend typecheck/build lulus, `docker compose -f docker-compose.yml config --quiet` lulus dengan dummy env, dan guardrail menolak `ports:` / `container_name:` / `privileged: true` / `network_mode: host` pada file VPS.

**AC-CI-02 — Deploy terkunci**  
Given `ENABLE_AUTO_DEPLOY` tidak `true`, when ada push ke `main`, then job deploy tidak jalan otomatis. Given `workflow_dispatch`, when CI lulus, then job deploy memakai `environment: production`, `needs` CI, SSH tanpa perintah tambahan, dan key sementara dihapus selalu.

**AC-CI-03 — Secret aman**  
Given commit yang di-push, when daftar file dan diff diperiksa, then tidak ada `.env`, private key, token, atau secret. Public key boleh ada di laporan chat.

**AC-CI-04 — Data Admin VPS**  
Given pekerjaan selesai, when laporan dikirim, then berisi slug `ramdan`, URL repo, isi public key `.pub`, fingerprint `ssh-keyscan`, dan daftar variabel `.env` (nama & kegunaan, tanpa nilai).

**AC-CI-05 — Compose VPS tetap patuh**  
Given `docker-compose.yml` setelah perubahan, when divalidasi, then domain `web-ramdan.kece.in` / `cms-ramdan.kece.in` / `api-ramdan.kece.in`, tanpa `ports:`/`container_name:`, web/cms/api di network `default`+`traefik`, postgres hanya `default`, dan `COOKIE_DOMAIN` tidak disetel.

---

## 7. Edge cases & risiko

- `ForceCommand` di VPS: SSH deploy **tidak** boleh menambah perintah remote (`git pull`, `docker compose`, dll.).
- Dummy env CI harus cukup panjang agar compose tidak gagal `:?`.
- Network `traefik` bersifat `external`; `compose config` lokal tidak membutuhkan network itu untuk lolos `--quiet`, tetapi `compose up` di VPS membutuhkan network itu sudah ada.
- Deploy ke produksi belum boleh dianggap live sampai Admin VPS daftar key + peserta menjalankan workflow, dan gerbang Security/QA untuk build terbaru masih terbuka.
- Repo publik: semua yang di-push terlihat siapa pun.
- Token GitHub dari vault: jangan ditulis ke config git / remote URL; rekomendasikan cabut jika tidak dipakai lagi.

---

## 8. Verifikasi wajib sebelum “selesai”

1. `docker compose -f docker-compose.yml config --quiet` (dengan dummy env).
2. Guardrail compose VPS (tidak ada `ports:` / `container_name:` / `privileged` / `network_mode: host`).
3. YAML workflow valid.
4. Backend lint + typecheck + test + build; frontend typecheck + build (jika environment lokal mendukung).
5. `git log` / `git ls-files` / diff: tidak ada `.env` atau private key.
6. Cek remote: `origin/main` (dan `origin/Project1`) menunjuk commit baru.
7. Jangan klaim Actions sudah hijau kecuali status GitHub dicek.

---

## 9. Handoff

- **Ke:** DevOps Engineer  
- **Path brief:** `docs/CICD-TASK-BRIEF.md`  
- **Path folder:** `/Users/ramdan.agung/Documents/2026/Latihan AI`  
- **Yang BA tidak kerjakan:** menulis workflow, generate key, set secret GitHub, commit/push (bukan kode produksi/infra BA).
