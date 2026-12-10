# Database Schema — ExploreWorld Travels

PostgreSQL relational schema managed via **Knex.js** migrations (`backend/src/db/migrations/`) and seeds (`backend/src/db/seeds/`).

## Tables Overview

### 1. `users` (Admins)
Stores admin/staff accounts for dashboard authentication.
- `id` (`uuid`, PK)
- `name` (`varchar(120)`)
- `email` (`varchar(255)`, unique)
- `password_hash` (`text`, Argon2id)
- `role` (`varchar(32)`, `'owner' | 'staff'` — legacy `'admin'` migrated to `'owner'`)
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
- `image_url` (`text`), `image_public_id` (`varchar(255)`, nullable), `image_alt` (`varchar(255)`)
- `highlights` (`jsonb`, default `'[]'`)
- `starting_price` (`integer`), `starting_price_label` (`varchar(64)`)
- `is_featured`, `is_active`, `is_published` (`boolean`)
- `display_order` (`integer`)
- `created_at`, `updated_at` (`timestamptz`)

### 4. `packages`
Tour packages linked to `destinations` (`destination_id -> destinations.id`).
- `id` (`uuid`, PK)
- `destination_id` (`uuid`, FK -> `destinations.id`, `ON DELETE SET NULL`)
- `slug` (`varchar(150)`, unique)
- `name`, `title` (`varchar(150)`)
- `destination_name` (`varchar(120)`)
- `duration` (`varchar(100)`), `duration_days` (`integer`), `duration_nights` (`integer`)
- `starting_price` (`integer`), `price_per_person` (`numeric(12,2)`), `currency` (`varchar(10)`), `price_display` (`varchar(64)`)
- `description`, `short_description`, `full_description` (`text`)
- `highlights`, `itinerary`, `gallery`, `inclusions`, `exclusions` (`jsonb`)
- `image_url` (`text`), `image_public_id` (`varchar(255)`), `image_alt` (`varchar(255)`)
- `is_featured`, `is_active`, `is_published` (`boolean`)
- `display_order` (`integer`)
- `created_at`, `updated_at` (`timestamptz`)

### 5. `package_itineraries`
Normalized day-by-day itinerary entries per tour package.
- `id` (`uuid`, PK)
- `package_id` (`uuid`, FK -> `packages.id`, `ON DELETE CASCADE`)
- `day_number` (`integer`, unique per `package_id`, `CHECK (day_number >= 1)`)
- `title` (`varchar(200)`)
- `description` (`text`)
- `image_url` (`text`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 6. `customers`
Traveller CRM records.
- `id` (`uuid`, PK)
- `full_name` (`varchar(120)`)
- `email` (`varchar(255)`, nullable, unique)
- `phone` (`varchar(20)`, unique)
- `internal_notes` (`text`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 7. `enquiries`
Customer trip enquiries submitted via the public form.
- `id` (`uuid`, PK)
- `customer_id` (`uuid`, FK -> `customers.id`, `ON DELETE SET NULL`, nullable)
- `package_id` (`uuid`, FK -> `packages.id`, `ON DELETE SET NULL`, nullable)
- `destination_id` (`uuid`, FK -> `destinations.id`, `ON DELETE SET NULL`, nullable)
- `assigned_admin_id` (`uuid`, FK -> `users.id`, `ON DELETE SET NULL`, nullable)
- `full_name` (`varchar(120)`)
- `enquiry_reference` (`varchar(40)`, unique, e.g. `ENQ-YYYYMMDD-XXXXXX`)
- `mobile_number` (`varchar(20)`)
- `email` (`varchar(255)`, nullable)
- `destination` (`varchar(150)`)
- `travel_date` (`date`)
- `travellers` (`integer`)
- `message` (`text`, nullable)
- `status` (`varchar(32)`, default `'new'`)
- `admin_notes` (`text`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 8. `enquiry_notes`
Audit trail of internal follow-up notes per enquiry.
- `id` (`uuid`, PK)
- `enquiry_id` (`uuid`, FK -> `enquiries.id`, `ON DELETE CASCADE`)
- `admin_id` (`uuid`, FK -> `users.id`, `ON DELETE RESTRICT`)
- `note` (`text`)
- `created_at` (`timestamp`)

### 9. `bookings`
Confirmed/pending trip bookings protected against accidental deletion.
- `id` (`uuid`, PK)
- `booking_reference` (`varchar(40)`, unique)
- `enquiry_id` (`uuid`, FK -> `enquiries.id`, `ON DELETE SET NULL`, nullable)
- `customer_id` (`uuid`, FK -> `customers.id`, `ON DELETE RESTRICT`)
- `package_id` (`uuid`, FK -> `packages.id`, `ON DELETE RESTRICT`)
- `travel_start_date`, `travel_end_date` (`date`, `CHECK (travel_end_date >= travel_start_date)`)
- `travellers` (`integer`, `CHECK (travellers >= 1)`)
- `agreed_total_amount` (`numeric(12,2)`, `CHECK (agreed_total_amount >= 0)`)
- `currency` (`varchar(10)`, default `'INR'`)
- `status` (`varchar(32)`, default `'pending'`)
- `notes` (`text`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 10. `payments`
Payment records tied to bookings.
- `id` (`uuid`, PK)
- `booking_id` (`uuid`, FK -> `bookings.id`, `ON DELETE RESTRICT`)
- `amount` (`numeric(12,2)`, `CHECK (amount > 0)`)
- `currency` (`varchar(10)`, default `'INR'`)
- `payment_method` (`varchar(50)`)
- `payment_status` (`varchar(32)`, default `'pending'`)
- `transaction_reference` (`varchar(120)`, nullable, unique)
- `paid_at` (`timestamp`, nullable)
- `created_at` (`timestamp`)

### 11. `testimonials`
Traveller reviews displayed on the public site and managed from the admin dashboard.
- `id` (`uuid`, PK)
- `name`, `location`, `trip`, `quote`
- `rating` (`integer`, default `5`)
- `image_url` (`text`, nullable)
- `is_featured`, `is_active`, `is_published` (`boolean`)
- `display_order` (`integer`)
- `created_at`, `updated_at` (`timestamptz`)

### 12. `site_settings`
Centralized agency configuration (name, contact, hero/about copy, WhatsApp number, social links).
- `id` (`uuid`, PK)
- `key` (`varchar(64)`, unique, default `'general'`)
- `agency_name`, `tagline`, `description`, `logo_url`
- `whatsapp_number`, `phone_display`, `email`, `address`, `business_hours`
- `about_description`, `hero_title`, `hero_description`, `social_links` (`jsonb`)
- `demo_notice` (`text`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 13. `booking_reference_counters`
Atomic yearly counter for collision-safe sequential booking references (`EWT-YYYY-NNNN`).
- `year` (`integer`, PK)
- `last_seq` (`integer`, default `0`)
- `updated_at` (`timestamp`)

### 14. `notifications`
In-app notification feed scoped to Owners (`recipient_user_id IS NULL`) or assigned Staff users.
- `id` (`uuid`, PK)
- `recipient_user_id` (`uuid`, FK -> `users.id`, `ON DELETE CASCADE`, nullable)
- `type` (`varchar(50)`: `'new_enquiry' | 'enquiry_assigned' | 'booking_created'`)
- `title` (`varchar(200)`)
- `message` (`text`)
- `link` (`varchar(255)`, nullable)
- `is_read` (`boolean`, default `false`)
- `created_at` (`timestamp`)

## Knex Commands (`backend/`)

```bash
npm run db:migrate   # Apply pending migrations
npm run db:status    # Check migration status
npm run db:rollback  # Roll back latest migration batch
npm run db:seed      # Run idempotent seed files
```
