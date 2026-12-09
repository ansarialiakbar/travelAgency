# ExploreWorld Travels — Architecture Overview

## Repository Layout

- `frontend/` — Next.js 16 (App Router, TypeScript, Tailwind CSS v4, shadcn/ui) serving both the public travel agency website and the `/admin` dashboard.
- `backend/` — Node.js + Express.js + TypeScript REST API (`/api/v1/*`).
- `docs/` — Technical documentation covering architecture, setup, database schema, and API specifications.

## System Responsibilities

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| Public Storefront | Next.js 16 App Router (`(public)`), Partial Prerendering (`<Suspense>`), Tailwind CSS v4 | Home showcase, `/destinations/[slug]` & `/packages/[slug]` detail pages, hybrid DB + WhatsApp enquiry form |
| Admin Dashboard | Next.js 16 App Router (`(admin)`), `shadcn/ui`, Zod | Protected `/admin` workspace for Destinations, Tour Packages, Enquiries, Testimonials, and Site Settings |
| REST API & Auth | Express.js, TypeScript, Zod, Argon2id, `express-session`, `express-rate-limit` | Input validation, rate limiting, admin session auth, business logic |
| Database | PostgreSQL, Knex.js, `connect-pg-simple` | Relational data storage, schema migrations, seeds, and PostgreSQL-backed sessions |
| Media Storage | Cloudinary, Multer | Validated image uploads (max 5 MB, JPEG/PNG/WebP/AVIF) and CDN delivery |

## Key Architectural Flows

### 1. Same-Origin Session Cookies via Next.js Rewrite
- `frontend/next.config.ts` rewrites `/api/v1/:path*` to `BACKEND_INTERNAL_URL` (`http://localhost:4000` by default).
- Browser requests from `/admin` and public forms target `/api/v1/*` on the Next.js origin, allowing the Express `ew_sid` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` in production) to operate as a first-party cookie.

### 2. Authentication & Session Lifecycle
- Passwords are hashed with **Argon2id** (`users` table).
- `POST /api/v1/auth/login` verifies credentials, regenerates the session ID to prevent session fixation, and persists session state in PostgreSQL `sessions` via `connect-pg-simple`.
- All `/api/v1/admin/*` routes enforce `requireAuth` (verifying the user exists and is active in PostgreSQL) and `requireAdmin`.

### 3. Hybrid Enquiry + WhatsApp Workflow
- Public submissions via `EnquiryForm` validate inputs client-side, save the lead to PostgreSQL via `POST /api/v1/enquiries`, and immediately launch WhatsApp (`wa.me`) using the agency's dynamic `whatsappNumber` from `site_settings`.
- Admins manage incoming leads (`new` → `contacted` → `quoted` → `closed`), record notes, and can reply directly on WhatsApp from `/admin/enquiries`.

### 4. Cloudinary Media Flow
- Admin uploads from `ImageUploader` send `multipart/form-data` to `POST /api/v1/admin/uploads`.
- Multer enforces MIME allowlist (`JPEG`, `PNG`, `WebP`, `AVIF`) and a `5 MB` limit in memory before streaming to Cloudinary under `${CLOUDINARY_FOLDER}/{destinations|packages|general}`.
- `frontend/next.config.ts` allows `res.cloudinary.com` in `images.remotePatterns`.
