# ExploreWorld Travels

Full-stack travel agency web application and admin dashboard built with Next.js (App Router), Express.js, TypeScript, Tailwind CSS v4, shadcn/ui, Knex.js, and PostgreSQL.

## Repository Structure

```text
travelAgency/
├── frontend/   # Next.js 16 App Router (public storefront + /admin dashboard)
├── backend/    # Express.js REST API (TypeScript, Knex.js, PostgreSQL, Zod, Argon2, Cloudinary)
└── docs/       # Architecture, API specification, database schema, and setup guide
```

## Quick Start

1. **Backend** (`http://localhost:4000`):
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Set DATABASE_URL, SESSION_SECRET, and Cloudinary keys in .env
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```
2. **Frontend** (`http://localhost:3000`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Documentation

- [Architecture Overview](./docs/architecture.md)
- [Local Setup Guide](./docs/setup.md)
- [Database Schema](./docs/database-schema.md)
- [API Specification](./docs/api-spec.md)
