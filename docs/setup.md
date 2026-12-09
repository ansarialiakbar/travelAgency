# Local Setup Guide

## Prerequisites

- **Node.js**: v22+ (verified with v22.14.0)
- **npm**: v11+
- **PostgreSQL**: v15+
- **Cloudinary Account**: Required for uploading destination/package images from the Admin Dashboard

## 1. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env`:
- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Random 32+ char secret (required in production)
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` — Initial admin credentials for seeding
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Cloudinary credentials

Run migrations, seed initial data, and start the API server:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

Verify health check (`http://localhost:4000/api/v1/health`):

```bash
curl http://localhost:4000/api/v1/health
```

### Available Backend Scripts

- `npm run dev` — Starts Express with `tsx watch`
- `npm run build` — Compiles TypeScript to `dist/`
- `npm run start` — Runs compiled server from `dist/server.js`
- `npm run typecheck` — Runs `tsc --noEmit`
- `npm run db:migrate` — Applies pending Knex migrations
- `npm run db:rollback` — Rolls back latest migration batch
- `npm run db:status` — Checks migration status
- `npm run db:seed` — Runs idempotent seed files
- `npm run admin:create` — Secure CLI script to create an initial owner/admin account (`--name "..." --email "..." --password "..."`)

## 2. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

The Next.js application runs on `http://localhost:3000`:
- **Public website**: `http://localhost:3000`
- **Destinations**: `http://localhost:3000/destinations` and `http://localhost:3000/destinations/<slug>`
- **Packages**: `http://localhost:3000/packages` and `http://localhost:3000/packages/<slug>`
- **About & Contact**: `http://localhost:3000/about` and `http://localhost:3000/contact`
- **Admin login**: `http://localhost:3000/admin/login`
- **Admin dashboard**: `http://localhost:3000/admin/dashboard` (and `/admin`)
- **API proxy**: Requests to `/api/v1/*` are forwarded to `BACKEND_INTERNAL_URL` (defaults to `http://localhost:4000`) via `next.config.ts` rewrites.

### Available Frontend Scripts

- `npm run dev` — Starts Next.js development server
- `npm run build` — Creates production build
- `npm run start` — Starts production server
- `npm run lint` — Runs ESLint
