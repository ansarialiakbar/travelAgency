import type { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
  const destinations = [
    {
      slug: "kashmir",
      name: "Kashmir",
      country: "India",
      tagline: "Valleys, Shikaras & Alpine Meadows",
      description:
        "Glide across tranquil Dal Lake, explore snow-dusted slopes in Gulmarg, and unwind amid Pahalgam's pine-lined rivers.",
      image_url: "/images/dest-kashmir.jpg",
      image_alt:
        "Traditional wooden houseboats moored on calm Dal Lake waters in Srinagar, Kashmir",
      starting_price: 18999,
      starting_price_label: "From ₹18,999",
      is_featured: true,
      is_active: true,
      display_order: 1,
    },
    {
      slug: "bali",
      name: "Bali",
      country: "Indonesia",
      tagline: "Temples, Rice Terraces & Tropical Shores",
      description:
        "Experience serene lakeside temples, Ubud's emerald rice terraces, private pool villas, and golden coastal sunsets.",
      image_url: "/images/dest-bali.jpg",
      image_alt:
        "Pura Ulun Danu Bratan water temple reflecting in Lake Beratan in Bali",
      starting_price: 42999,
      starting_price_label: "From ₹42,999",
      is_featured: true,
      is_active: true,
      display_order: 2,
    },
    {
      slug: "dubai",
      name: "Dubai",
      country: "UAE",
      tagline: "Iconic Skylines & Golden Desert Dunes",
      description:
        "Combine futuristic architecture and waterfront dining with thrilling evening desert safaris and family attractions.",
      image_url: "/images/dest-dubai.jpg",
      image_alt: "Dubai skyline and Burj Khalifa illuminated at dusk",
      starting_price: 35999,
      starting_price_label: "From ₹35,999",
      is_featured: true,
      is_active: true,
      display_order: 3,
    },
    {
      slug: "switzerland",
      name: "Switzerland",
      country: "Europe",
      tagline: "Scenic Rail Journeys & Alpine Peaks",
      description:
        "Ride panoramic mountain railways past crystal lakes, historic towns, and glacier peaks across Lucerne, Interlaken, and Zermatt.",
      image_url: "/images/dest-switzerland.jpg",
      image_alt:
        "Snow-covered Matterhorn peak towering above Zermatt in the Swiss Alps",
      starting_price: 89999,
      starting_price_label: "From ₹89,999",
      is_featured: true,
      is_active: true,
      display_order: 4,
    },
  ];

  await knex("destinations").insert(destinations).onConflict("slug").ignore();

  const destinationRows = await knex("destinations").select("id", "slug");
  const destinationBySlug = new Map<string, string>(
    destinationRows.map((row) => [row.slug, row.id])
  );

  const packages = [
    {
      destination_id: destinationBySlug.get("kashmir") ?? null,
      slug: "kashmir-escape",
      name: "Kashmir Escape",
      destination_name: "Kashmir",
      duration: "5 Days / 4 Nights",
      starting_price: 18999,
      price_display: "₹18,999",
      description:
        "A relaxing valley getaway covering Srinagar houseboats, Gulmarg gondola viewpoints, and scenic Pahalgam excursions.",
      highlights: JSON.stringify([
        "1 Night Dal Lake Houseboat Stay",
        "Gulmarg & Pahalgam Day Trips",
        "Private Sightseeing Transfers",
      ]),
      itinerary: JSON.stringify([]),
      inclusions: JSON.stringify([]),
      exclusions: JSON.stringify([]),
      image_url: "/images/dest-kashmir.jpg",
      image_alt: "Scenic view of Dal Lake and mountain ranges in Kashmir",
      is_featured: true,
      is_active: true,
      display_order: 1,
    },
    {
      destination_id: destinationBySlug.get("bali") ?? null,
      slug: "bali-paradise",
      name: "Bali Paradise",
      destination_name: "Bali",
      duration: "6 Days / 5 Nights",
      starting_price: 42999,
      price_display: "₹42,999",
      description:
        "Balanced tropical retreat pairing Ubud's cultural heartland with coastal resorts, temple tours, and island hopping.",
      highlights: JSON.stringify([
        "Ubud & Seminyak Resort Stays",
        "Tanah Lot & Uluwatu Temple Tours",
        "Nusa Penida Day Excursion",
      ]),
      itinerary: JSON.stringify([]),
      inclusions: JSON.stringify([]),
      exclusions: JSON.stringify([]),
      image_url: "/images/dest-bali.jpg",
      image_alt: "Traditional Balinese lakeside temple surrounded by calm water",
      is_featured: true,
      is_active: true,
      display_order: 2,
    },
    {
      destination_id: destinationBySlug.get("dubai") ?? null,
      slug: "dubai-experience",
      name: "Dubai Experience",
      destination_name: "Dubai",
      duration: "5 Days / 4 Nights",
      starting_price: 35999,
      price_display: "₹35,999",
      description:
        "Curated city-and-desert itinerary featuring Burj Khalifa observation views, Marina dhow cruise, and BBQ desert safari.",
      highlights: JSON.stringify([
        "Half-Day Modern Dubai City Tour",
        "Desert Safari with BBQ Dinner",
        "Dubai Marina Dhow Cruise",
      ]),
      itinerary: JSON.stringify([]),
      inclusions: JSON.stringify([]),
      exclusions: JSON.stringify([]),
      image_url: "/images/dest-dubai.jpg",
      image_alt: "Modern skyscrapers and waterfront lights in Dubai",
      is_featured: true,
      is_active: true,
      display_order: 3,
    },
    {
      destination_id: destinationBySlug.get("switzerland") ?? null,
      slug: "switzerland-explorer",
      name: "Switzerland Explorer",
      destination_name: "Switzerland",
      duration: "7 Days / 6 Nights",
      starting_price: 89999,
      price_display: "₹89,999",
      description:
        "An unforgettable European alpine circuit featuring Swiss rail passes, Mount Titlis snow excursions, and lakeside towns.",
      highlights: JSON.stringify([
        "Lucerne, Interlaken & Zurich",
        "Swiss Travel Pass Included",
        "Mount Titlis Cable Car Excursion",
      ]),
      itinerary: JSON.stringify([]),
      inclusions: JSON.stringify([]),
      exclusions: JSON.stringify([]),
      image_url: "/images/dest-switzerland.jpg",
      image_alt: "Alpine peaks and valley scenery in Switzerland",
      is_featured: true,
      is_active: true,
      display_order: 4,
    },
  ];

  await knex("packages").insert(packages).onConflict("slug").ignore();
}
