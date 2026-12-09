import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("customers", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("full_name", 120).notNullable();
    table.string("email", 255).nullable().unique();
    table.string("phone", 20).notNullable().unique();
    table.text("internal_notes").nullable();
    table.timestamps(true, true);

    table.index(["full_name"], "idx_customers_full_name");
  });

  await knex.schema.alterTable("enquiries", (table) => {
    table
      .uuid("customer_id")
      .nullable()
      .references("id")
      .inTable("customers")
      .onDelete("SET NULL");
    table
      .uuid("destination_id")
      .nullable()
      .references("id")
      .inTable("destinations")
      .onDelete("SET NULL");
    table
      .uuid("assigned_admin_id")
      .nullable()
      .references("id")
      .inTable("users")
      .onDelete("SET NULL");

    table.index(["customer_id"], "idx_enquiries_customer_id");
    table.index(["destination_id"], "idx_enquiries_destination_id");
    table.index(["assigned_admin_id"], "idx_enquiries_assigned_admin_id");
  });

  await knex.schema.createTable("enquiry_notes", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("enquiry_id")
      .notNullable()
      .references("id")
      .inTable("enquiries")
      .onDelete("CASCADE");
    table
      .uuid("admin_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("RESTRICT");
    table.text("note").notNullable();
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());

    table.index(["enquiry_id", "created_at"], "idx_enquiry_notes_enquiry");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("enquiry_notes");

  await knex.schema.alterTable("enquiries", (table) => {
    table.dropIndex(["customer_id"], "idx_enquiries_customer_id");
    table.dropIndex(["destination_id"], "idx_enquiries_destination_id");
    table.dropIndex(["assigned_admin_id"], "idx_enquiries_assigned_admin_id");
    table.dropColumn("customer_id");
    table.dropColumn("destination_id");
    table.dropColumn("assigned_admin_id");
  });

  await knex.schema.dropTableIfExists("customers");
}
