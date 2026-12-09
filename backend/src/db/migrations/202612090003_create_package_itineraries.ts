import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("package_itineraries", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table
      .uuid("package_id")
      .notNullable()
      .references("id")
      .inTable("packages")
      .onDelete("CASCADE");
    table.integer("day_number").notNullable();
    table.string("title", 200).notNullable();
    table.text("description").notNullable();
    table.text("image_url").nullable();
    table.timestamps(true, true);

    table.unique(["package_id", "day_number"], {
      indexName: "uq_package_itineraries_package_day",
    });
    table.index(["package_id"], "idx_package_itineraries_package_id");
  });

  await knex.raw(`
    ALTER TABLE package_itineraries
    ADD CONSTRAINT chk_package_itineraries_day_positive
    CHECK (day_number >= 1);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("package_itineraries");
}
