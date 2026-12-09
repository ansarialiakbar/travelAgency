import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("testimonials", (table) => {
    table.text("image_url").nullable();
    table.boolean("is_published").notNullable().defaultTo(true);
  });

  await knex("testimonials").update({
    is_published: knex.ref("is_active"),
  });

  await knex.schema.alterTable("site_settings", (table) => {
    table.text("logo_url").nullable();
    table.text("about_description").nullable();
    table.string("hero_title", 255).nullable();
    table.text("hero_description").nullable();
    table.jsonb("social_links").notNullable().defaultTo("{}");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("site_settings", (table) => {
    table.dropColumn("logo_url");
    table.dropColumn("about_description");
    table.dropColumn("hero_title");
    table.dropColumn("hero_description");
    table.dropColumn("social_links");
  });

  await knex.schema.alterTable("testimonials", (table) => {
    table.dropColumn("image_url");
    table.dropColumn("is_published");
  });
}
