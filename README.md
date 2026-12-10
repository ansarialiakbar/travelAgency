# ExploreWorld Travels

Complete full-stack travel agency platform and agency management CRM built with **Next.js 16 (App Router)**, **Express.js**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, **Recharts**, **Knex.js**, and **PostgreSQL**.

## Features

- **Public Storefront (`/`):** Dynamic hero, about copy, social links, published destinations, searchable/filterable tour packages, photo galleries, ordered day-by-day itineraries, published testimonials, WhatsApp quote integration, and rate-limited enquiry intake with spam protection.
- **Admin Auth & RBAC (`/admin/*`):** Argon2id password hashing, PostgreSQL-backed `express-session` (`HttpOnly`, `SameSite=Lax`, `Secure` in production), CSRF defense, and **Owner / Staff** role isolation (`staff` scoped strictly to assigned enquiries & linked customers).
- **Content & Media Management:** Packages, Destinations, dedicated Itinerary Builder (`/admin/packages/[id]/itinerary`), Testimonials publishing, Website Settings, and Cloudinary uploads with automatic cleanup on replace/delete.
- **CRM, Bookings & Finance:** Deduplicated Customer CRM (`/admin/customers`), Enquiry timelines & notes (`/admin/enquiries`), Enquiry-to-Booking conversion (`EWT-YYYY-NNNN`), manual payment ledger with balance validation (`/admin/bookings`), and Booking Confirmation PDF downloads.
- **Analytics & Notifications:** Live Recharts dashboard analytics with date filters, REST in-app notifications, and failure-resilient Nodemailer email notifications.

## Repository Structure

```text
travelAgency/
├── frontend/             # Next.js 16 App Router (public website + /admin dashboard)
├── backend/              # Express.js REST API, Knex migrations/seeds & automated tests
├── docs/                 # Architecture, DB schema, API spec, deployment & troubleshooting
├── render.yaml           # Render deployment blueprint (Express API + managed PostgreSQL)
└── README.md
```

## Quick Start

1. **Backend (`http://localhost:4000`)**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Configure DATABASE_URL, SESSION_SECRET, and optional Cloudinary / SMTP keys
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```

2. **Create Initial Owner Account (CLI)**
   ```bash
   cd backend
   npm run admin:create -- --name "Agency Owner" --email "owner@example.com" --password "<StrongPassword>" --role owner
   ```

3. **Frontend (`http://localhost:3000`)**
   ```bash
   cd frontend
   npm install
   cp .env.example .env.local
   npm run dev
   ```

## Automated Verification

```bash
# Backend typecheck, production compile, and automated Node test suite
cd backend
npm run typecheck && npm run build && npm test

# Frontend TypeScript & ESLint verification
cd frontend
npx tsc --noEmit && npm run lint
```

## Documentation

- [Frontend Guide](./frontend/README.md)
- [Backend Guide](./backend/README.md)
- [Architecture Overview](./docs/architecture.md)
- [Local Setup Guide](./docs/setup.md)
- [Database Schema](./docs/database-schema.md)
- [API Specification](./docs/api-spec.md)
- [Production Deployment Guide](./docs/deployment.md)
- [Troubleshooting Guide](./docs/troubleshooting.md)
