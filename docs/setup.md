# Local Setup Guide

## Prerequisites

- **Node.js**: v22+ (currently verified with v22.14.0)
- **npm**: v11+
- **PostgreSQL**: v15+ (required starting in Phase 3)
- **Cloudinary Account**: Required starting in Phase 6 for image uploads

## 1. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

The Next.js app runs on `http://localhost:3000`:
- Public website: `http://localhost:3000`
- Admin login & dashboard: `http://localhost:3000/admin/login` and `http://localhost:3000/admin`
- API proxy: Requests to `/api/v1/*` on Next.js are forwarded to `BACKEND_INTERNAL_URL` (defaults to `http://localhost:4000`) via `next.config.ts` rewrites so HTTP-only session cookies work seamlessly.

### Available Frontend Scripts

- `npm run dev` — Starts Next.js development server
- `npm run build` — Creates production build
- `npm run start` — Starts production server
- `npm run lint` — Runs ESLint

## 2. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
# Update DATABASE_URL and SESSION_SECRET in .env
# Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET for image uploads
npm run db:migrate
npm run db:seed
npm run dev
```

The Express API server runs on `http://localhost:4000`.

Verify health check:

```bash
curl http://localhost:4000/api/v1/health
```

### Available Backend Scripts

- `npm run dev` — Starts Express with `tsx watch`
- `npm run build` — Compiles TypeScript to `dist/`
- `npm run start` — Runs compiled server from `dist/server.js`
- `npm run typecheck` — Runs `tsc --noEmit`
