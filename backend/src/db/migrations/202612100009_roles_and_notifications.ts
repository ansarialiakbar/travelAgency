import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // Normalize legacy 'admin' role rows to 'owner' while keeping backward-compatible guards in app code
  await knex("users").where({ role: "admin" }).update({ role: "owner" });

  await knex.schema.createTable("notifications", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("recipient_user_id")
      .nullable()
      .references("id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("type", 50).notNullable();
    table.string("title", 200).notNullable();
    table.text("message").notNullable();
    table.string("link", 255).nullable();
    table.boolean("is_read").notNullable().defaultTo(false);
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());

    table.index(
      ["recipient_user_id", "is_read", "created_at"],
      "idx_notifications_recipient_read"
    );
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("notifications");
  await knex("users").where({ role: "owner" }).update({ role: "admin" });
}
