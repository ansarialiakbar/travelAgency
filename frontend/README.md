# ExploreWorld Travels — Frontend (`frontend/`)

Next.js 16 (App Router) web application serving both the public ExploreWorld Travels website and the protected Admin Console (`/admin/*`).

## Tech Stack

- **Framework**: Next.js 16.5.1 (App Router, `cacheComponents: true`)
- **Language**: TypeScript 5
- **UI**: React 19, Tailwind CSS v4, shadcn/ui, Lucide React
- **Charts**: Recharts (`AreaChart` for monthly enquiry & booking trends)
- **Validation**: Zod

## Routes

### Public Storefront (`src/app/(public)/`)
- `/` — Homepage (Hero, Featured Destinations, Curated Packages, Why Choose Us, About, Testimonials, Contact & Enquiry Form)
- `/destinations` & `/destinations/[slug]` — Destination catalog & related packages
- `/packages` & `/packages/[slug]` — Searchable/filterable tour packages with gallery, day-by-day itinerary, inclusions/exclusions, and enquiry CTA
- `/about` & `/contact` — Agency overview and contact information
- `/robots.txt` & `/sitemap.xml` — Generated via [robots.ts](./src/app/robots.ts) and [sitemap.ts](./src/app/sitemap.ts)

### Admin Console (`src/app/(admin)/admin/`)
- `/admin/login` — Session-based login
- `/admin/dashboard` (`/admin`) — Analytics KPIs, Recharts trends, popular destinations, recent enquiries/bookings
- `/admin/packages` & `/admin/packages/[id]/itinerary` — Full package CRUD + dedicated itinerary builder
- `/admin/destinations` — Destination management & Cloudinary uploads
- `/admin/enquiries` & `/admin/enquiries/[id]` — Enquiry CRM, workflow statuses, admin assignment, follow-up notes
- `/admin/customers` & `/admin/customers/[id]` — Deduplicated customer profiles, private notes, enquiry & booking history
- `/admin/bookings` & `/admin/bookings/[id]` — Booking conversion, manual payment tracking, and PDF confirmation download
- `/admin/itineraries` — Package itinerary directory
- `/admin/testimonials` — Review publishing & management
- `/admin/team` — Owner-only team & role (`owner` / `staff`) management
- `/admin/settings` — Agency profile, hero/about copy, logo upload, WhatsApp, and social links

## Environment Variables

Copy `frontend/.env.example` to `frontend/.env.local` for local development:

```env
BACKEND_INTERNAL_URL=http://localhost:4000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Security**: Never expose database URLs, Cloudinary API secrets, or session secrets via `NEXT_PUBLIC_*`. `BACKEND_INTERNAL_URL` stays server-only for SSR fetches and Next.js `/api/v1/*` rewrites.

## Scripts

```bash
npm run dev      # Start Next.js dev server (http://localhost:3000)
npx tsc --noEmit # Run TypeScript type check
npm run lint     # Run ESLint
npm run build    # Create production Next.js build
npm run start    # Serve production build
```

## Deploying to Vercel

1. Set **Root Directory** to `frontend`.
2. Add environment variables: `BACKEND_INTERNAL_URL` (your HTTPS Express API URL) and `NEXT_PUBLIC_SITE_URL` (your HTTPS frontend domain).
3. `frontend/vercel.json` automatically configures `X-Robots-Tag: noindex, nofollow` and `X-Frame-Options: DENY` on `/admin/*`.
