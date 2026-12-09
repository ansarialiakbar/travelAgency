# API Specification — ExploreWorld Travels

Base URL: `http://localhost:4000/api/v1`

Authentication uses **PostgreSQL-backed HTTP-only cookies** (`ew_sid`) via `express-session` and `connect-pg-simple`.

---

## Health

### `GET /health`
Verifies Express server and PostgreSQL connectivity.

**Response `200 OK`**
```json
{
  "status": "ok",
  "service": "exploreworld-backend",
  "environment": "development",
  "database": "connected",
  "timestamp": "2026-12-09T06:51:38.302Z"
}
```

---

## Authentication (`/auth`)

### `POST /auth/login`
Authenticates an admin user with email and password (Argon2id verification), regenerates the session ID, stores the session in PostgreSQL, and sets an `HttpOnly` cookie (`ew_sid`).

Rate limited to **10 requests per 15 minutes** per IP.

**Request Body**
```json
{
  "email": "admin@exploreworld.example",
  "password": "ChangeMe123!"
}
```

**Response `200 OK`**
```json
{
  "status": "ok",
  "user": {
    "id": "uuid",
    "name": "ExploreWorld Admin",
    "email": "admin@exploreworld.example",
    "role": "admin",
    "createdAt": "2026-12-09T06:45:00.000Z"
  }
}
```

**Errors**: `400` validation error, `401` invalid credentials, `429` rate limit exceeded.

---

### `GET /auth/me`
Returns the currently authenticated user. Requires valid `ew_sid` session cookie.

**Response `200 OK`**
```json
{
  "status": "ok",
  "user": {
    "id": "uuid",
    "name": "ExploreWorld Admin",
    "email": "admin@exploreworld.example",
    "role": "admin",
    "createdAt": "2026-12-09T06:45:00.000Z"
  }
}
```

**Errors**: `401` when unauthenticated or user is inactive.

---

### `POST /auth/logout`
Destroys the session row in PostgreSQL and clears the `ew_sid` cookie.

**Response `200 OK`**
```json
{
  "status": "ok",
  "message": "Logged out successfully"
}
```

---

## Destinations (`/destinations` & `/admin/destinations`)

### Public
- `GET /destinations` — List active destinations (optional `?featured=true`).
- `GET /destinations/:slug` — Get a single active destination and its active tour packages.

### Admin (requires `ew_sid` admin session)
- `GET /admin/destinations` — List all destinations (active & inactive).
- `GET /admin/destinations/:id` — Get destination by UUID.
- `POST /admin/destinations` — Create a destination (`slug` auto-generated from `name` if omitted; `startingPriceLabel` formatted if omitted).
- `PATCH /admin/destinations/:id` — Update a destination by UUID.
- `DELETE /admin/destinations/:id` — Delete a destination by UUID.

---

## Tour Packages (`/packages` & `/admin/packages`)

### Public
- `GET /packages` — List active packages (optional `?destination=<slugOrName>`, `?featured=true`, `?search=<text>`).
- `GET /packages/:slug` — Get a single active package by slug.

### Admin (requires `ew_sid` admin session)
- `GET /admin/packages` — List all packages (optional `?destinationId=<uuid>`).
- `GET /admin/packages/:id` — Get package by UUID.
- `POST /admin/packages` — Create a package (supports `highlights`, `itinerary`, `inclusions`, `exclusions`).
- `PATCH /admin/packages/:id` — Update a package by UUID.
- `DELETE /admin/packages/:id` — Delete a package by UUID.

---

## Testimonials (`/testimonials` & `/admin/testimonials`)

### Public
- `GET /testimonials` — List active testimonials (optional `?featured=true`).

### Admin (requires `ew_sid` admin session)
- `GET /admin/testimonials` — List all testimonials.
- `POST /admin/testimonials` — Create a testimonial (`rating` 1–5).
- `PATCH /admin/testimonials/:id` — Update a testimonial by UUID.
- `DELETE /admin/testimonials/:id` — Delete a testimonial by UUID.

---

## Site Settings (`/settings` & `/admin/settings`)

### Public
- `GET /settings` — Fetch agency profile, WhatsApp number, contact details, and demo notice.

### Admin (requires `ew_sid` admin session)
- `GET /admin/settings` — Fetch current site settings.
- `PATCH /admin/settings` — Update site settings (`whatsappNumber` normalized to digits).
