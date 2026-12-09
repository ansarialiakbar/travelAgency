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
