# Deploy ke VPS (Traefik) — Portfolio Website & CMS

Subdomain (peserta `ramdan`, domain `kece.in`):
- Web: `https://web-ramdan.kece.in`
- Admin CMS: `https://cms-ramdan.kece.in` (aplikasi Vue yang sama; `/` diarahkan ke `/dashboard`)
- API: `https://api-ramdan.kece.in`

## Prasyarat
- Docker + Docker Compose di VPS; network Traefik sudah ada: `docker network ls | grep traefik`
- Entrypoint `websecure` dan certresolver `letsencrypt` sudah dikonfigurasi di Traefik.
- DNS `web-`, `cms-`, `api-ramdan.kece.in` mengarah ke IP VPS.

## Langkah
```bash
git clone https://github.com/ramduns/latihan_AI.git && cd latihan_AI   # atau: git pull
cp .env.example .env
# isi POSTGRES_PASSWORD, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ANALYTICS_SALT:
#   openssl rand -hex 32
nano .env
docker compose up -d --build
docker compose ps          # semua service harus Up / healthy
docker compose logs -f api # cek "Executed migration" dan "listening on port 4000"
```

## Verifikasi
```bash
curl https://api-ramdan.kece.in/health      # {"status":"ok"}
curl -I https://web-ramdan.kece.in          # 200
curl -I https://cms-ramdan.kece.in          # 302 -> /dashboard
```

## Catatan
- Tidak ada `ports:` dan `container_name:`; nama container otomatis `ramdan-portfolio-<service>-1`.
- URL API frontend ditanam saat build (`VITE_API_BASE_URL`). Ganti `PESERTA`/`BASE_DOMAIN` → build ulang: `docker compose up -d --build`.
- CORS API hanya mengizinkan origin web dan cms (`CORS_ORIGINS`, diatur di compose).
- Belum ada SMTP: set `EMAIL_LOG_BODY=true` sementara agar tautan verifikasi muncul di `docker compose logs api`; kembalikan ke `false` setelah SMTP ada.
- Lokal: `docker compose -f docker-compose.local.yml up -d --build`.

## Rollback
`git checkout <commit-sebelumnya> && docker compose up -d --build`. Data tetap di volume `postgres_data` dan `uploads_data`. Hentikan tanpa hapus data: `docker compose down` (jangan pakai `-v`).
