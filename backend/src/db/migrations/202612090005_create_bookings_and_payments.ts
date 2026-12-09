import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("bookings", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("booking_reference", 40).notNullable().unique();
    table
      .uuid("enquiry_id")
      .nullable()
      .references("id")
      .inTable("enquiries")
      .onDelete("SET NULL");
    table
      .uuid("customer_id")
      .notNullable()
      .references("id")
      .inTable("customers")
      .onDelete("RESTRICT");
    table
      .uuid("package_id")
      .notNullable()
      .references("id")
      .inTable("packages")
      .onDelete("RESTRICT");
    table.date("travel_start_date").notNullable();
    table.date("travel_end_date").notNullable();
    table.integer("travellers").notNullable().defaultTo(1);
    table.decimal("agreed_total_amount", 12, 2).notNullable();
    table.string("currency", 10).notNullable().defaultTo("INR");
    table.string("status", 32).notNullable().defaultTo("pending");
    table.text("notes").nullable();
    table.timestamps(true, true);

    table.index(["customer_id"], "idx_bookings_customer_id");
    table.index(["package_id"], "idx_bookings_package_id");
    table.index(["status", "travel_start_date"], "idx_bookings_status_date");
  });

  await knex.raw(`
    ALTER TABLE bookings
    ADD CONSTRAINT chk_bookings_dates CHECK (travel_end_date >= travel_start_date),
    ADD CONSTRAINT chk_bookings_travellers CHECK (travellers >= 1),
    ADD CONSTRAINT chk_bookings_amount CHECK (agreed_total_amount >= 0);
  `);

  await knex.schema.createTable("payments", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("booking_id")
      .notNullable()
      .references("id")
      .inTable("bookings")
      .onDelete("RESTRICT");
    table.decimal("amount", 12, 2).notNullable();
    table.string("currency", 10).notNullable().defaultTo("INR");
    table.string("payment_method", 50).notNullable();
    table.string("payment_status", 32).notNullable().defaultTo("pending");
    table.string("transaction_reference", 120).nullable().unique();
    table.timestamp("paid_at").nullable();
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());

    table.index(["booking_id"], "idx_payments_booking_id");
    table.index(["payment_status"], "idx_payments_status");
  });

  await knex.raw(`
    ALTER TABLE payments
    ADD CONSTRAINT chk_payments_amount_positive CHECK (amount > 0);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("payments");
  await knex.schema.dropTableIfExists("bookings");
}
