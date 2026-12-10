# Production Deployment Guide — ExploreWorld Travels

This guide covers deploying ExploreWorld Travels cleanly with **Vercel** (Next.js frontend), **Render or Railway** (Express.js backend), **Managed PostgreSQL**, and **Cloudinary** over **HTTPS** with custom domains.

---

## 1. Pre-Deployment Security Checklist

1. Never commit `.env` files (`.gitignore` already excludes `.env` and `.env.*`, keeping only `.env.example`).
2. Generate a cryptographically random 64-char `SESSION_SECRET` (`openssl rand -hex 32`).
3. Ensure no secrets (`DATABASE_URL`, `SESSION_SECRET`, `CLOUDINARY_API_SECRET`, `SMTP_PASS`) are placed in `frontend/` `NEXT_PUBLIC_*` environment variables.
4. Confirm `NODE_ENV=production` on the backend so Express sets `trust proxy = 1`, `ew_sid` cookies use `Secure` + `HttpOnly` + `SameSite=Lax`, and internal 500 error details are hidden.

---

## 2. Managed PostgreSQL Setup

Provision a PostgreSQL 15+ database (Render Postgres, Railway Postgres, Supabase, or Neon).

- Copy the external/internal **Connection String** into `DATABASE_URL`.
- Set `DATABASE_SSL=true` (or `auto` if the URL includes `?sslmode=require`).
- Enable **automated daily backups / point-in-time recovery** in your provider's PostgreSQL dashboard, and test manual `pg_dump` backups before major migrations:
  ```bash
  pg_dump "$DATABASE_URL" -Fc -f backup-$(date +%F).dump
  ```

---

## 3. Cloudinary Production Configuration

1. Create a dedicated production folder (e.g., `CLOUDINARY_FOLDER=exploreworld-travels-prod`).
2. Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` on the backend service **only** (never in Vercel/frontend env vars).
3. Restrict allowed upload formats (`JPEG`, `PNG`, `WebP`, `AVIF`, 5 MB max) — enforced automatically on both frontend and `uploadSingleImage` Multer middleware.

---

## 4. Backend Deployment (Render or Railway)

### Option A: Render (`render.yaml`)
A Blueprint file is included at [`/render.yaml`](../render.yaml):
- **Root Directory**: `backend`
- **Build Command**: `npm ci && npm run build`
- **Start Command**: `npm run db:migrate:prod && npm run start`
- **Health Check Path**: `/api/v1/health`

### Option B: Railway (`backend/railway.json`)
Configuration is included at [`backend/railway.json`](../backend/railway.json):
- **Root Directory**: `backend`
- **Build Command**: `npm ci && npm run build`
- **Start Command**: `npm run db:migrate:prod && npm run start`

### Required Backend Environment Variables
```env
NODE_ENV=production
PORT=4000
FRONTEND_URL=https://exploreworld.example,https://www.exploreworld.example
DATABASE_URL=postgresql://...
DATABASE_SSL=true
SESSION_SECRET=<random-64-char-hex>
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLOUDINARY_FOLDER=exploreworld-travels-prod
EMAIL_PROVIDER=smtp
EMAIL_FROM=ExploreWorld Travels <bookings@exploreworld.example>
AGENCY_NOTIFICATION_EMAIL=hello@exploreworld.example
SMTP_HOST=smtp.provider.example
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=...
SMTP_PASS=...
```

### Creating the Initial Owner & Running First-Time Seeds
Run one-off admin creation against the production database using your backend shell:
```bash
node dist/scripts/create-admin.js --name "Agency Owner" --email "owner@yourdomain.com" --password "<StrongPassword>" --role owner
```
*(Avoid running demo seeds in production if you want a blank catalog; or remove fictional demo testimonials immediately in `/admin/testimonials`.)*

---

## 5. Frontend Deployment (Vercel)

1. Import the Git repository in Vercel and set **Root Directory** to `frontend`.
2. Vercel detects Next.js and applies [`frontend/vercel.json`](../frontend/vercel.json).
3. Configure Vercel Environment Variables (Production):
   - `BACKEND_INTERNAL_URL`: `https://api.yourdomain.com` (or your Render/Railway HTTPS URL; **no trailing slash**)
   - `NEXT_PUBLIC_SITE_URL`: `https://yourdomain.com`
4. Notice how Next.js rewrites (`/api/v1/:path*` → `${BACKEND_INTERNAL_URL}/api/v1/:path*`) keep admin authentication cookies (`ew_sid`) first-party on your frontend domain without requiring third-party cookie relaxation.

---

## 6. HTTPS & Custom Domain Verification

1. Attach custom domains in both **Vercel** (`yourdomain.com` / `www.yourdomain.com`) and **Render/Railway** (`api.yourdomain.com`). Both platforms provision Let's Encrypt TLS certificates automatically.
2. Update `FRONTEND_URL` on the backend to match every custom frontend origin (`https://yourdomain.com,https://www.yourdomain.com`), and update `NEXT_PUBLIC_SITE_URL` + `BACKEND_INTERNAL_URL` in Vercel.
3. Verify post-deploy:
   - `https://yourdomain.com/` loads destinations, packages, testimonials, and settings.
   - `https://yourdomain.com/robots.txt` blocks `/admin` and points to `https://yourdomain.com/sitemap.xml`.
   - `https://api.yourdomain.com/api/v1/health` returns `200` (`"database": "connected"`).
   - Signing in at `https://yourdomain.com/admin/login` sets an `HttpOnly`, `Secure`, `SameSite=Lax` cookie and passes CSRF checks.
