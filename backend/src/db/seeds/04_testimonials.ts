import type { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
  const existingCount = await knex("testimonials")
    .count<{ count: string }>("id as count")
    .first();

  if (Number(existingCount?.count ?? 0) > 0) {
    return;
  }

  await knex("testimonials").insert([
    {
      name: "Aarav Mehta",
      location: "Pune",
      trip: "Kashmir Escape (Demo)",
      quote:
        "Everything from our Srinagar airport pickup to the Gulmarg day trip was paced comfortably for our parents. Having clear communication on WhatsApp made planning effortless.",
      rating: 5,
      is_featured: true,
      is_active: true,
      display_order: 1,
    },
    {
      name: "Neha & Rohan Kapoor",
      location: "Bengaluru",
      trip: "Bali Paradise (Demo)",
      quote:
        "Splitting our stay between quiet Ubud greenery and the Seminyak coast gave us the exact mix of culture and relaxation we wanted without feeling rushed.",
      rating: 5,
      is_featured: true,
      is_active: true,
      display_order: 2,
    },
    {
      name: "Siddharth Nair",
      location: "Mumbai",
      trip: "Switzerland Explorer (Demo)",
      quote:
        "The rail pass connections between Lucerne and Interlaken were straightforward, and the itinerary recommendations helped us make the most of every alpine day.",
      rating: 5,
      is_featured: true,
      is_active: true,
      display_order: 3,
    },
  ]);
}
