# Troubleshooting Guide — ExploreWorld Travels

Common setup, runtime, security, and deployment issues with verified fixes.

---

## 1. Database Connection Fails (`ECONNREFUSED` or SSL Error)

- **Local Development**: Confirm PostgreSQL is running on `localhost:5432`, `backend/.env` has a valid `DATABASE_URL`, and `DATABASE_SSL=auto` (or `false`).
- **Production (Render / Railway / Neon / Supabase)**: Managed Postgres requires TLS. Set `DATABASE_SSL=true` in backend environment variables (handled automatically in [`knexfile.ts`](../backend/src/db/knexfile.ts) and [`db.ts`](../backend/src/config/db.ts)).

## 2. Production Migrations Run Zero Files (`dist/db/migrations`)

- Do not run `npm run db:migrate` (`tsx src/db/migrate.ts`) if devDependencies were pruned in production.
- Always use `npm run db:migrate:prod` (`node dist/db/migrate.js latest`) after `npm run build`. `knexfile.ts` automatically resolves `.js` files when executed from `dist/`.

## 3. Admin Login Fails Immediately (`401` or Cookie Not Persisting)

- Ensure `BACKEND_INTERNAL_URL` is configured properly in `frontend/` so browser requests go to `/api/v1/...` on the same Next.js origin (keeping `ew_sid` first-party).
- Verify `FRONTEND_URL` on the backend exactly matches the browser's origin (`https://yourdomain.com`, without trailing slash).
- Confirm `SESSION_SECRET` is 32+ characters and the `sessions` table exists (`npm run db:migrate`).
- Check that the user account has `is_active = true` and `role` is `"owner"`, `"admin"`, or `"staff"`.

## 4. `403 Invalid CSRF token` or `Request origin is not allowed`

- The frontend API client ([`frontend/src/lib/api.ts`](../frontend/src/lib/api.ts)) automatically fetches `/api/v1/auth/csrf-token` and attaches `X-CSRF-Token` on authenticated mutations.
- If your server restarted or session changed, reload the page or log out and back in so the cached CSRF token refreshes.
- Ensure `FRONTEND_URL` includes all active domains (`https://example.com,https://www.example.com`).

## 5. Cloudinary Upload Returns `503` or `401/403`

- Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are set in `backend/.env` (server-side only).
- Ensure uploaded files are `JPEG`, `PNG`, `WebP`, or `AVIF` and `<= 5 MB`.
- When deploying updates, verify the Cloudinary API key has delete/admin permissions if you use automatic cleanup on image replacement/deletion.

## 6. SMTP Email Failures

- Setting `EMAIL_PROVIDER=console` logs email summaries locally without requiring SMTP credentials.
- In production with `EMAIL_PROVIDER=smtp`, if an SMTP host temporarily rejects connections, enquiry and booking creation still succeed cleanly (`sendEmailSafely` logs the error without rolling back database transactions). Check backend logs (`[Email:smtp] Non-fatal delivery error`) to diagnose SMTP credentials or port `587` / `465` (`SMTP_SECURE`).

## 7. Next.js `CLIENT_HOOK_DYNAMIC` / `blocking-prerender-client-hook`

- With `cacheComponents: true` in `next.config.ts`, any Client Component calling `usePathname()`, `useParams()`, or `useSearchParams()` must be rendered inside a `<Suspense>` boundary, and Server Components performing uncached fetches must also be wrapped in `<Suspense>`.
