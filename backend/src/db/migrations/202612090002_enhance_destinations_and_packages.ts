import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("destinations", (table) => {
    table.jsonb("highlights").notNullable().defaultTo("[]");
    table.boolean("is_published").notNullable().defaultTo(true);
  });

  await knex("destinations").update({
    is_published: knex.ref("is_active"),
  });

  await knex.schema.alterTable("packages", (table) => {
    table.string("title", 150).nullable();
    table.text("short_description").nullable();
    table.text("full_description").nullable();
    table.integer("duration_days").notNullable().defaultTo(1);
    table.integer("duration_nights").notNullable().defaultTo(0);
    table.decimal("price_per_person", 12, 2).notNullable().defaultTo(0);
    table.string("currency", 10).notNullable().defaultTo("INR");
    table.jsonb("gallery").notNullable().defaultTo("[]");
    table.boolean("is_published").notNullable().defaultTo(true);

    table.index(
      ["is_published", "is_featured"],
      "idx_packages_published_featured"
    );
  });

  await knex("packages").update({
    title: knex.ref("name"),
    short_description: knex.ref("description"),
    full_description: knex.ref("description"),
    price_per_person: knex.ref("starting_price"),
    is_published: knex.ref("is_active"),
  });

  await knex.raw(`
    ALTER TABLE packages
    ADD CONSTRAINT chk_packages_price_non_negative
    CHECK (price_per_person >= 0);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE packages
    DROP CONSTRAINT IF EXISTS chk_packages_price_non_negative;
  `);

  await knex.schema.alterTable("packages", (table) => {
    table.dropIndex(
      ["is_published", "is_featured"],
      "idx_packages_published_featured"
    );
    table.dropColumn("title");
    table.dropColumn("short_description");
    table.dropColumn("full_description");
    table.dropColumn("duration_days");
    table.dropColumn("duration_nights");
    table.dropColumn("price_per_person");
    table.dropColumn("currency");
    table.dropColumn("gallery");
    table.dropColumn("is_published");
  });

  await knex.schema.alterTable("destinations", (table) => {
    table.dropColumn("highlights");
    table.dropColumn("is_published");
  });
}
