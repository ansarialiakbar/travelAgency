# ExploreWorld Travels — Architecture Overview

## Repository Layout

- `frontend/` — Next.js 16 (App Router, TypeScript, Tailwind CSS v4) serving both the public travel agency website and the `/admin` dashboard.
- `backend/` — Node.js + Express.js + TypeScript REST API (`/api/v1/*`).
- `docs/` — Technical documentation covering architecture, setup, database schema, and API specifications.

## Planned System Responsibilities

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| Public Website & Admin UI | Next.js (App Router), Tailwind CSS v4, shadcn/ui, Lucide React | Server/client rendering, SEO, public holiday showcase, and admin management dashboard |
| REST API & Auth | Express.js, TypeScript, Zod, Argon2, `express-session` | Request validation, authentication, session enforcement, business logic |
| Database | PostgreSQL, Knex.js, `connect-pg-simple` | Relational data storage, migrations, seeds, and PostgreSQL-backed sessions |
| Media Storage | Cloudinary, Multer | Validated image uploads and CDN delivery |

## Current Status (Phase 2)

- Existing Next.js storefront safely migrated into `frontend/`.
- Base Express + TypeScript backend initialized in `backend/` with Zod-validated environment configuration, security headers (`helmet`), CORS, error handling, and `GET /api/v1/health`.
