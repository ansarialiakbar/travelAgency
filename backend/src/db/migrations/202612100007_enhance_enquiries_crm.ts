import type { Knex } from "knex";

function normalizePhoneForBackfill(raw: string): string {
  const cleaned = raw.replace(/[\s()-]/g, "");
  let digits = cleaned;
  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 20);
}

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("enquiries", (table) => {
    table.string("enquiry_reference", 40).nullable();
    table.string("email", 255).nullable();
  });

  const existingRows = await knex("enquiries").select(
    "id",
    "full_name",
    "mobile_number",
    "customer_id",
    "created_at",
    "enquiry_reference"
  );

  for (const row of existingRows) {
    const updates: Record<string, unknown> = {};

    if (!row.enquiry_reference) {
      const datePart = new Date(row.created_at || Date.now())
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "");
      const suffix = String(row.id).replace(/-/g, "").slice(0, 6).toUpperCase();
      updates.enquiry_reference = `ENQ-${datePart}-${suffix}`;
    }

    if (!row.customer_id && row.mobile_number) {
      const normalizedPhone = normalizePhoneForBackfill(
        String(row.mobile_number)
      );
      if (normalizedPhone) {
        let customer = await knex("customers")
          .where({ phone: normalizedPhone })
          .first("id");

        if (!customer) {
          const [inserted] = await knex("customers")
            .insert({
              full_name: String(row.full_name || "Traveller").slice(0, 120),
              phone: normalizedPhone,
            })
            .returning("id");
          customer = inserted;
        }
        updates.customer_id = customer.id;
      }
    }

    if (Object.keys(updates).length > 0) {
      await knex("enquiries").where({ id: row.id }).update(updates);
    }
  }

  await knex.schema.alterTable("enquiries", (table) => {
    table.string("enquiry_reference", 40).notNullable().alter();
    table.unique(["enquiry_reference"], "uq_enquiries_reference");
    table.index(["created_at"], "idx_enquiries_created_at");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("enquiries", (table) => {
    table.dropIndex(["created_at"], "idx_enquiries_created_at");
    table.dropUnique(["enquiry_reference"], "uq_enquiries_reference");
    table.dropColumn("email");
    table.dropColumn("enquiry_reference");
  });
}
