# API Specification — ExploreWorld Travels

Base URL: `http://localhost:4000/api/v1`

Postman collection ready for import: [exploreworld-public-api.postman_collection.json](./exploreworld-public-api.postman_collection.json)

## Response Envelope

### Success
```json
{
  "success": true,
  "message": "Packages fetched successfully",
  "data": [],
  "meta": {}
}
```

### Error
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {}
}
```

---

## Health

### `GET /health`
Verifies Express server and PostgreSQL connectivity.

---

## Destinations (`/destinations`)

### `GET /destinations`
Lists published, active destinations ordered by `displayOrder`, including `highlights` and `packageCount`.
- Optional query: `?featured=true|false`

### `GET /destinations/:slug`
Returns a single published destination (`data.destination`) and its published tour packages (`data.packages`). Returns `404` if missing or unpublished.

---

## Tour Packages (`/packages`)

### `GET /packages`
Lists published, active tour packages with associated destination metadata and pagination.
- Query parameters (Zod-validated):
  - `destination`: filter by destination slug or name
  - `search`: search by package title, name, destination, or description
  - `minPrice`, `maxPrice`: numeric price range (`minPrice <= maxPrice`)
  - `featured`: `true | false`
  - `page`: page number (default `1`)
  - `limit`: items per page (default `20`, max `50`)
- Response `meta`: `{ "page": 1, "limit": 20, "total": 4, "totalPages": 1 }`

### `GET /packages/:slug`
Returns a single published package including associated destination info and normalized day-by-day `itinerary` entries from `package_itineraries`. Returns `404` if missing or unpublished.

---

## Testimonials (`/testimonials`)

### `GET /testimonials`
Lists published, active traveller testimonials (optional `?featured=true|false`).

---

## Public Site Settings (`/settings/public`)

### `GET /settings/public` (alias: `GET /settings`)
Returns public agency details, hero/about copy, contact info, WhatsApp number, and social links.

---

## Enquiries (`/enquiries`)

### `POST /enquiries`
Submits a public trip enquiry (rate-limited: 15 requests per 15 minutes per IP, with honeypot spam check). Validates Indian 10-digit mobile number, optional `email`, non-past `travelDate` (`YYYY-MM-DD`), `travellers` (`1–50`), and optional `packageId` / `destinationId`. Inside a database transaction, deduplicates/creates a customer record by normalized phone, generates a unique `enquiryReference`, sets initial `status: "new"`, and returns a public receipt without internal notes.

---

## Admin Endpoints (`/auth` & `/admin/*`)

Authentication uses **PostgreSQL-backed HTTP-only cookies** (`ew_sid`) with CSRF protection (`Sec-Fetch-Site`, `Origin`/`Referer` verification, and optional `X-CSRF-Token`).
- `POST /auth/login` — Rate-limited login; regenerates session ID, stores `userId`, `role`, and `csrfToken` in PostgreSQL `sessions`
- `POST /auth/logout` — Destroys PostgreSQL session and clears `ew_sid` cookie
- `GET /auth/me` — Returns active authenticated admin profile (no `password_hash`)
- `GET /auth/csrf-token` — Returns session-bound `csrfToken` for `X-CSRF-Token` header
- `POST /auth/change-password` — Verifies current password via Argon2id, hashes new password, revokes other active sessions, and regenerates session ID
- `GET/POST/PATCH/DELETE /admin/destinations`
- `GET/POST/PATCH/DELETE /admin/packages` & `PATCH /admin/packages/:id/status` (admin list supports `?search=`, `?destinationId=`, `?status=all|published|unpublished`, `?sortBy=displayOrder|createdAt|price|title`, `?sortOrder=asc|desc`, `?page=`, `?limit=`; `DELETE` automatically archives/unpublishes packages referenced by `bookings`)
- `GET/POST /admin/packages/:id/itinerary`, `PATCH/DELETE /admin/packages/:id/itinerary/:dayId`, `PUT /admin/packages/:id/itinerary/reorder` — Dedicated day-by-day itinerary builder enforcing unique sequential `dayNumber` per package and syncing `package_itineraries` with `packages.itinerary`
- `GET/POST/PATCH/DELETE /admin/testimonials`
- `GET/PATCH /admin/settings`
- `GET /admin/enquiries` — Supports `?status=new|contacted|follow_up|quoted|converted|cancelled|closed`, `?search=`, `?dateFrom=YYYY-MM-DD`, `?dateTo=YYYY-MM-DD`, `?assignedAdminId=`, `?page=`, `?limit=`
- `GET /admin/enquiries/stats` & `GET /admin/enquiries/assignees`
- `GET/PATCH/DELETE /admin/enquiries/:id` & `GET/POST /admin/enquiries/:id/notes`
- `GET /admin/customers`, `GET /admin/customers/:id`, `GET /admin/customers/:id/history`, `PATCH /admin/customers/:id` — Deduplicated Customer CRM listing, profile & internal notes updates, enquiry history, and booking history
- `GET /admin/bookings`, `GET /admin/bookings/stats`, `POST /admin/bookings`, `GET /admin/bookings/:id`, `PATCH /admin/bookings/:id`, `PATCH /admin/bookings/:id/status` — Enquiry-to-booking conversion & booking lifecycle (`EWT-YYYY-NNNN` atomic reference generation, `pending | confirmed | completed | cancelled`)
- `GET /admin/bookings/:id/payments`, `POST /admin/bookings/:id/payments` — Manual payment ledger (`paid | pending | failed | refunded`) with transactional balance enforcement
- `GET /admin/bookings/:id/pdf` — Generates and streams booking confirmation PDF using real booking, customer, package, agency, and payment history data
- `GET /admin/analytics` — Owner-only PostgreSQL dashboard analytics (`overview`, `monthlyTrends`, `popularDestinations`, `recentEnquiries`, `recentBookings`) supporting `?dateFrom=`, `?dateTo=`, `?months=`
- `GET/POST/PATCH /admin/users` — Owner-only team & role management (`owner | staff`)
- `GET /admin/notifications`, `PATCH /admin/notifications/:id/read`, `POST /admin/notifications/read-all` — In-app REST notifications scoped to Owner/Staff roles
- `POST /admin/uploads` — Authenticated `multipart/form-data` upload (`image` file max 5 MB: JPEG, PNG, WebP, or AVIF; `folder` enum: `"destinations" | "packages" | "itineraries" | "testimonials" | "branding" | "general"`). Returns `{ url, publicId, width, height, format, bytes }`.
- `DELETE /admin/uploads` — Authenticated Cloudinary asset deletion (`{ publicId }` scoped under `CLOUDINARY_FOLDER/`). Destinations and packages also perform best-effort automatic cleanup of replaced or permanently deleted `image_public_id` assets.
