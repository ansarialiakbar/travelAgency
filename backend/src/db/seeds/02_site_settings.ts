import type { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
  await knex("site_settings")
    .insert({
      key: "general",
      agency_name: "ExploreWorld Travels",
      tagline: "Curated Domestic & International Holidays",
      description:
        "ExploreWorld Travels is a fictional demonstration travel agency showcasing thoughtfully planned domestic and international holiday experiences.",
      whatsapp_number: "917760793099",
      phone_display: "+91 98765 43210 (Demo)",
      email: "hello@exploreworld-demo.example",
      address: "402 Horizon Plaza, MG Road, Bengaluru 560001 (Demo Address)",
      business_hours: "Mon - Sat: 10:00 AM - 7:00 PM IST",
      demo_notice:
        "Illustrative Demo Content: Package prices, sample itineraries, testimonials, and contact details are fictional examples for portfolio demonstration and are subject to confirmation.",
    })
    .onConflict("key")
    .ignore();
}
