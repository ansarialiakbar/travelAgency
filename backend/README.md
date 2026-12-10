# ExploreWorld Travels — Backend API (`backend/`)

Node.js + Express + TypeScript REST API backed by PostgreSQL (`pg` + Knex.js), Argon2id password hashing, PostgreSQL-backed `express-session` authentication, Cloudinary media uploads, Nodemailer email notifications, and PDFKit confirmation generation.

## Architecture

Every request follows:

`Route → Middleware (Auth / RBAC / Rate Limit / CSRF / Multer / Zod) → Controller → Service → Knex/PostgreSQL`

### Key Modules (`src/modules/`)
- `auth/` — Login, logout, `/me`, CSRF token, password change (`Argon2id` + `connect-pg-simple`)
- `destinations/` — Public catalog & admin CRUD with Cloudinary cleanup
- `packages/` — Public search/filtering/pagination + admin CRUD, archive-on-booked-delete, and dedicated `/itinerary` builder endpoints
- `enquiries/` — Transactional public enquiry intake with mobile normalization, customer deduplication, honeypot & rate limiting, plus admin CRM & timestamped follow-up notes
- `customers/` — Deduplicated Customer CRM listing, profile/internal notes updates, and enquiry/booking history
- `bookings/` — Enquiry-to-booking conversion, atomic `EWT-YYYY-NNNN` sequence generation, manual payment ledger with row-locked balance enforcement, and `GET /:id/pdf` confirmation stream
- `testimonials/` — Public published reviews & admin management
- `settings/` — Agency settings, hero/about copy, logo, WhatsApp, and social links
- `uploads/` — Authenticated Cloudinary upload (`JPEG`, `PNG`, `WebP`, `AVIF`, max 5 MB) & deletion
- `analytics/` — Owner-only PostgreSQL aggregations & monthly trend series
- `users/` — Owner-only team & RBAC (`owner` / `staff`) management
- `notifications/` — REST-based in-app alerts scoped by role

## Environment Variables

See [`.env.example`](./.env.example). Required in production:
- `NODE_ENV=production`
- `DATABASE_URL` & `DATABASE_SSL=true` (or `auto`)
- `SESSION_SECRET` (minimum 32 random characters; startup fails in production if default)
- `FRONTEND_URL` (comma-separated allowed HTTPS origins for CORS & CSRF)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`
- `EMAIL_PROVIDER` (`console` for dev, `smtp` for production SMTP) + SMTP credentials

## Scripts

```bash
npm run dev             # Development watch server (http://localhost:4000)
npm run typecheck       # TypeScript validation
npm run build           # Compile src/ to dist/
npm run start           # Start production compiled server (dist/server.js)
npm test                # Run automated Node test suite (tests/*.test.ts)
npm run db:migrate      # Run Knex migrations (dev TypeScript runner)
npm run db:migrate:prod # Run compiled Knex migrations in production (dist/db/migrate.js)
npm run db:seed         # Seed baseline destinations, packages, testimonials & owner
npm run admin:create    # Interactive/CLI creation of initial Owner or Staff account
```
