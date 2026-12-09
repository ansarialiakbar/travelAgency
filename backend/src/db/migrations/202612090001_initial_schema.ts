import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // 1. Admin & staff users
  await knex.schema.createTable("users", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("name", 120).notNullable();
    table.string("email", 255).notNullable().unique();
    table.text("password_hash").notNullable();
    table.string("role", 32).notNullable().defaultTo("admin");
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamps(true, true);
  });

  // 2. PostgreSQL-backed sessions (connect-pg-simple compatible schema)
  await knex.schema.createTable("sessions", (table) => {
    table.string("sid").primary().notNullable();
    table.json("sess").notNullable();
    table.timestamp("expire", { precision: 6 }).notNullable();
    table.index(["expire"], "idx_sessions_expire");
  });

  // 3. Destinations
  await knex.schema.createTable("destinations", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("slug", 120).notNullable().unique();
    table.string("name", 120).notNullable();
    table.string("country", 120).notNullable();
    table.string("tagline", 255).notNullable();
    table.text("description").notNullable();
    table.text("image_url").notNullable();
    table.string("image_public_id", 255).nullable();
    table.string("image_alt", 255).notNullable();
    table.integer("starting_price").notNullable().defaultTo(0);
    table.string("starting_price_label", 64).notNullable();
    table.boolean("is_featured").notNullable().defaultTo(true);
    table.boolean("is_active").notNullable().defaultTo(true);
    table.integer("display_order").notNullable().defaultTo(0);
    table.timestamps(true, true);

    table.index(["is_active", "display_order"], "idx_destinations_active_order");
  });

  // 4. Tour packages
  await knex.schema.createTable("packages", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("destination_id")
      .nullable()
      .references("id")
      .inTable("destinations")
      .onDelete("SET NULL");
    table.string("slug", 150).notNullable().unique();
    table.string("name", 150).notNullable();
    table.string("destination_name", 120).notNullable();
    table.string("duration", 100).notNullable();
    table.integer("starting_price").notNullable();
    table.string("price_display", 64).notNullable();
    table.text("description").notNullable();
    table.jsonb("highlights").notNullable().defaultTo("[]");
    table.jsonb("itinerary").notNullable().defaultTo("[]");
    table.jsonb("inclusions").notNullable().defaultTo("[]");
    table.jsonb("exclusions").notNullable().defaultTo("[]");
    table.text("image_url").notNullable();
    table.string("image_public_id", 255).nullable();
    table.string("image_alt", 255).notNullable();
    table.boolean("is_featured").notNullable().defaultTo(true);
    table.boolean("is_active").notNullable().defaultTo(true);
    table.integer("display_order").notNullable().defaultTo(0);
    table.timestamps(true, true);

    table.index(["is_active", "display_order"], "idx_packages_active_order");
    table.index(["destination_id"], "idx_packages_destination_id");
  });

  // 5. Traveller enquiries
  await knex.schema.createTable("enquiries", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("package_id")
      .nullable()
      .references("id")
      .inTable("packages")
      .onDelete("SET NULL");
    table.string("full_name", 120).notNullable();
    table.string("mobile_number", 20).notNullable();
    table.string("destination", 150).notNullable();
    table.date("travel_date").notNullable();
    table.integer("travellers").notNullable();
    table.text("message").nullable();
    table.string("status", 32).notNullable().defaultTo("new");
    table.text("admin_notes").nullable();
    table.timestamps(true, true);

    table.index(["status", "created_at"], "idx_enquiries_status_created");
  });

  // 6. Testimonials
  await knex.schema.createTable("testimonials", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("name", 120).notNullable();
    table.string("location", 120).notNullable();
    table.string("trip", 150).notNullable();
    table.text("quote").notNullable();
    table.integer("rating").notNullable().defaultTo(5);
    table.boolean("is_featured").notNullable().defaultTo(true);
    table.boolean("is_active").notNullable().defaultTo(true);
    table.integer("display_order").notNullable().defaultTo(0);
    table.timestamps(true, true);

    table.index(["is_active", "display_order"], "idx_testimonials_active_order");
  });

  // 7. Site & WhatsApp settings
  await knex.schema.createTable("site_settings", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("key", 64).notNullable().unique();
    table.string("agency_name", 150).notNullable();
    table.string("tagline", 255).notNullable();
    table.text("description").notNullable();
    table.string("whatsapp_number", 20).notNullable();
    table.string("phone_display", 64).notNullable();
    table.string("email", 255).notNullable();
    table.text("address").notNullable();
    table.string("business_hours", 150).notNullable();
    table.text("demo_notice").nullable();
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("site_settings");
  await knex.schema.dropTableIfExists("testimonials");
  await knex.schema.dropTableIfExists("enquiries");
  await knex.schema.dropTableIfExists("packages");
  await knex.schema.dropTableIfExists("destinations");
  await knex.schema.dropTableIfExists("sessions");
  await knex.schema.dropTableIfExists("users");
}
