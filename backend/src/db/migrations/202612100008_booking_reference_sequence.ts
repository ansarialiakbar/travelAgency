import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("booking_reference_counters", (table) => {
    table.integer("year").primary();
    table.integer("last_seq").notNullable().defaultTo(0);
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
  });

  // Seed counter state from any existing EWT-YYYY-NNNN rows to guarantee zero collisions
  const existing = await knex("bookings").select("booking_reference");
  const maxByYear = new Map<number, number>();

  for (const row of existing) {
    const match = /^EWT-(\d{4})-(\d+)$/.exec(String(row.booking_reference || ""));
    if (!match) continue;
    const year = Number(match[1]);
    const seq = Number(match[2]);
    if (Number.isInteger(year) && Number.isInteger(seq)) {
      maxByYear.set(year, Math.max(maxByYear.get(year) ?? 0, seq));
    }
  }

  for (const [year, lastSeq] of maxByYear.entries()) {
    await knex("booking_reference_counters")
      .insert({ year, last_seq: lastSeq })
      .onConflict("year")
      .merge({ last_seq: lastSeq });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("booking_reference_counters");
}
