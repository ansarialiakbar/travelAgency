# Database Schema — ExploreWorld Travels

PostgreSQL relational schema managed via **Knex.js** migrations (`backend/src/db/migrations/`) and seeds (`backend/src/db/seeds/`).

## Tables Overview

### 1. `users`
Stores admin/staff accounts for dashboard authentication.
- `id` (`uuid`, PK)
- `name` (`varchar(120)`)
- `email` (`varchar(255)`, unique)
- `password_hash` (`text`, Argon2id)
- `role` (`varchar(32)`, default `'admin'`)
- `is_active` (`boolean`, default `true`)
- `created_at`, `updated_at` (`timestamptz`)

### 2. `sessions`
PostgreSQL-backed session storage compatible with `connect-pg-simple`.
- `sid` (`varchar`, PK)
- `sess` (`json`)
- `expire` (`timestamp(6)`, indexed)

### 3. `destinations`
Travel destinations displayed on the homepage and destination detail views.
- `id` (`uuid`, PK)
- `slug` (`varchar(120)`, unique)
- `name` (`varchar(120)`)
- `country` (`varchar(120)`)
- `tagline` (`varchar(255)`)
- `description` (`text`)
- `image_url` (`text`)
- `image_public_id` (`varchar(255)`, nullable, Cloudinary ID)
- `image_alt` (`varchar(255)`)
- `starting_price` (`integer`)
- `starting_price_label` (`varchar(64)`)
- `is_featured`, `is_active` (`boolean`)
- `display_order` (`integer`)
- `created_at`, `updated_at` (`timestamptz`)

### 4. `packages`
Tour packages linked optionally to a destination (`destination_id -> destinations.id`).
- `id` (`uuid`, PK)
- `destination_id` (`uuid`, FK -> `destinations.id`, `ON DELETE SET NULL`)
- `slug` (`varchar(150)`, unique)
- `name` (`varchar(150)`)
- `destination_name` (`varchar(120)`)
- `duration` (`varchar(100)`)
- `starting_price` (`integer`)
- `price_display` (`varchar(64)`)
- `description` (`text`)
- `highlights`, `itinerary`, `inclusions`, `exclusions` (`jsonb`)
- `image_url` (`text`)
- `image_public_id` (`varchar(255)`, nullable, Cloudinary ID)
- `image_alt` (`varchar(255)`)
- `is_featured`, `is_active` (`boolean`)
- `display_order` (`integer`)
- `created_at`, `updated_at` (`timestamptz`)

### 5. `enquiries`
Customer trip enquiries submitted via the public form.
- `id` (`uuid`, PK)
- `package_id` (`uuid`, FK -> `packages.id`, `ON DELETE SET NULL`, nullable)
- `full_name` (`varchar(120)`)
- `mobile_number` (`varchar(20)`)
- `destination` (`varchar(150)`)
- `travel_date` (`date`)
- `travellers` (`integer`)
- `message` (`text`, nullable)
- `status` (`varchar(32)`, default `'new'`)
- `admin_notes` (`text`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 6. `testimonials`
Traveller reviews displayed on the public site and managed from the admin dashboard.
- `id` (`uuid`, PK)
- `name`, `location`, `trip`, `quote`
- `rating` (`integer`, default `5`)
- `is_featured`, `is_active` (`boolean`)
- `display_order` (`integer`)
- `created_at`, `updated_at` (`timestamptz`)

### 7. `site_settings`
Centralized agency configuration (name, WhatsApp number, contact info, demo notice).
- `id` (`uuid`, PK)
- `key` (`varchar(64)`, unique, default `'general'`)
- `agency_name`, `tagline`, `description`
- `whatsapp_number`, `phone_display`, `email`, `address`, `business_hours`
- `demo_notice` (`text`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

## Knex Commands (`backend/`)

```bash
npm run db:migrate   # Apply pending migrations
npm run db:status    # Check migration status
npm run db:rollback  # Roll back latest migration batch
npm run db:seed      # Run idempotent seed files
```
