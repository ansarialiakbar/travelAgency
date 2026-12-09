import type { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
  await knex.transaction(async (trx) => {
    // 1. Enrich demo destination highlights idempotently
    const destinationHighlights: Record<string, string[]> = {
      kashmir: [
        "Shikara ride across Dal Lake",
        "Gulmarg Gondola panoramic viewpoints",
        "Pine-lined valleys of Pahalgam",
      ],
      bali: [
        "Ubud emerald rice terraces & artisan markets",
        "Sunset coastal temples at Tanah Lot & Uluwatu",
        "Island day excursion to Nusa Penida",
      ],
      dubai: [
        "Burj Khalifa & Downtown Dubai skyline",
        "Evening desert safari with BBQ dinner",
        "Dubai Marina dinner dhow cruise",
      ],
      switzerland: [
        "Scenic Swiss Travel Pass rail circuits",
        "Mount Titlis alpine cable car excursion",
        "Lakeside towns of Lucerne & Interlaken",
      ],
    };

    for (const [slug, highlights] of Object.entries(destinationHighlights)) {
      await trx("destinations")
        .where({ slug })
        .whereRaw("jsonb_array_length(highlights) = 0")
        .update({ highlights: JSON.stringify(highlights) });
    }

    // 2. Enrich demo package durations, inclusions, exclusions, and gallery
    const packageMetadata: Record<
      string,
      {
        duration_days: number;
        duration_nights: number;
        inclusions: string[];
        exclusions: string[];
        gallery: string[];
      }
    > = {
      "kashmir-escape": {
        duration_days: 5,
        duration_nights: 4,
        inclusions: [
          "3 Nights Hotel + 1 Night Dal Lake Houseboat Stay",
          "Daily Breakfast and Dinner",
          "Private AC Cab for Sightseeing & Airport Transfers",
        ],
        exclusions: [
          "Airfare or Train Tickets",
          "Gulmarg Gondola Phase 1 & 2 Tickets",
          "Personal Expenses & Pony Rides",
        ],
        gallery: ["/images/dest-kashmir.jpg"],
      },
      "bali-paradise": {
        duration_days: 6,
        duration_nights: 5,
        inclusions: [
          "3 Nights Ubud + 2 Nights Seminyak Resort Stay",
          "Daily Breakfast",
          "Private Airport & Sightseeing Transfers",
        ],
        exclusions: [
          "International Flights & Visa Fees",
          "Water Sports & Optional Spa Treatments",
          "Personal Expenses & Meals Not Mentioned",
        ],
        gallery: ["/images/dest-bali.jpg"],
      },
      "dubai-experience": {
        duration_days: 5,
        duration_nights: 4,
        inclusions: [
          "4 Nights 4-Star Hotel Accommodation",
          "Daily Breakfast + Marina Cruise & Desert BBQ Dinner",
          "Return Dubai Airport Transfers",
        ],
        exclusions: [
          "Return Airfare & UAE Tourist Visa",
          "Tourism Dirham Fee Payable at Hotel",
          "Personal Expenses",
        ],
        gallery: ["/images/dest-dubai.jpg"],
      },
      "switzerland-explorer": {
        duration_days: 7,
        duration_nights: 6,
        inclusions: [
          "6 Nights Hotel Stay with Daily Breakfast",
          "Second-Class Swiss Travel Pass",
          "Mount Titlis Excursion Ticket",
        ],
        exclusions: [
          "International Flights & Schengen Visa",
          "Lunches, Dinners & City Tourist Taxes",
          "Travel Insurance",
        ],
        gallery: ["/images/dest-switzerland.jpg"],
      },
    };

    for (const [slug, meta] of Object.entries(packageMetadata)) {
      await trx("packages")
        .where({ slug })
        .update({
          duration_days: meta.duration_days,
          duration_nights: meta.duration_nights,
          inclusions: JSON.stringify(meta.inclusions),
          exclusions: JSON.stringify(meta.exclusions),
          gallery: JSON.stringify(meta.gallery),
        });
    }

    // 3. Populate site_settings hero/about/social fields if unset
    await trx("site_settings")
      .where({ key: "general" })
      .whereNull("hero_title")
      .update({
        about_description:
          "ExploreWorld Travels is a fictional demonstration travel agency designed to showcase how modern holiday planners present customized domestic and international trips online.",
        hero_title: "Explore the World, One Journey at a Time.",
        hero_description:
          "Discover unforgettable destinations, carefully planned holidays, and travel experiences designed around you.",
        social_links: JSON.stringify({
          instagram: "https://instagram.com/exploreworld-demo",
          facebook: "https://facebook.com/exploreworld-demo",
        }),
      });

    // 4. Seed normalized sample itineraries into package_itineraries
    const packageRows = await trx("packages").select("id", "slug", "image_url");
    const packageBySlug = new Map(packageRows.map((p) => [p.slug, p]));

    const itinerariesBySlug: Record<
      string,
      Array<{ day_number: number; title: string; description: string }>
    > = {
      "kashmir-escape": [
        {
          day_number: 1,
          title: "Arrival in Srinagar & Dal Lake Shikara",
          description:
            "Airport pickup and check-in to a traditional Dal Lake houseboat, followed by a sunset Shikara ride.",
        },
        {
          day_number: 2,
          title: "Gulmarg Meadow Excursion",
          description:
            "Full-day scenic drive to Gulmarg with optional Gondola cable car ride and snow activities.",
        },
        {
          day_number: 3,
          title: "Pahalgam Valley & Lidder River",
          description:
            "Transfer to Pahalgam via saffron fields and Awantipora ruins; relax beside pine-lined rivers.",
        },
        {
          day_number: 4,
          title: "Srinagar Mughal Gardens",
          description:
            "Return to Srinagar and visit Nishat Bagh, Shalimar Bagh, and local handicraft markets.",
        },
        {
          day_number: 5,
          title: "Departure from Srinagar",
          description:
            "Breakfast and comfortable private drop-off at Srinagar Airport for your flight home.",
        },
      ],
      "bali-paradise": [
        {
          day_number: 1,
          title: "Arrival in Denpasar & Ubud Transfer",
          description:
            "Warm welcome at Ngurah Rai Airport and transfer to your tranquil Ubud resort.",
        },
        {
          day_number: 2,
          title: "Tegalalang Rice Terraces & Kintamani",
          description:
            "Explore Ubud's emerald rice terraces, coffee plantations, and Mount Batur viewpoints.",
        },
        {
          day_number: 3,
          title: "Nusa Penida Island Day Trip",
          description:
            "Speedboat excursion to Kelingking Cliff, Broken Beach, and Crystal Bay.",
        },
        {
          day_number: 4,
          title: "Transfer to Seminyak & Tanah Lot Sunset",
          description:
            "Check in near the coast and visit the iconic sea temple of Tanah Lot at sunset.",
        },
        {
          day_number: 5,
          title: "Uluwatu Cliff Temple & Leisure",
          description:
            "Free morning at the beach followed by an evening visit to Uluwatu Temple.",
        },
        {
          day_number: 6,
          title: "Departure from Bali",
          description:
            "Breakfast at the resort and private transfer to the airport.",
        },
      ],
      "dubai-experience": [
        {
          day_number: 1,
          title: "Arrival & Dubai Marina Dhow Cruise",
          description:
            "Airport transfer, hotel check-in, and an evening dinner cruise along Dubai Marina.",
        },
        {
          day_number: 2,
          title: "Modern Dubai City Tour & Burj Khalifa",
          description:
            "Photo stops at Jumeirah Mosque, Palm Jumeirah, and evening views from Burj Khalifa.",
        },
        {
          day_number: 3,
          title: "Desert Safari & BBQ Dinner",
          description:
            "Afternoon 4x4 dune bashing, camel rides, cultural performances, and desert BBQ dinner.",
        },
        {
          day_number: 4,
          title: "Leisure & Shopping Day",
          description:
            "Optional visits to Dubai Mall, Museum of the Future, or Global Village.",
        },
        {
          day_number: 5,
          title: "Departure from Dubai",
          description: "Breakfast and private airport drop-off.",
        },
      ],
      "switzerland-explorer": [
        {
          day_number: 1,
          title: "Arrival in Zurich & Transfer to Lucerne",
          description:
            "Board your Swiss train directly from Zurich Airport to scenic lakeside Lucerne.",
        },
        {
          day_number: 2,
          title: "Mount Titlis Snow Excursion",
          description:
            "Ride the rotating Rotair cable car to Mount Titlis summit and Ice Flyer.",
        },
        {
          day_number: 3,
          title: "GoldenPass Line to Interlaken",
          description:
            "Panoramic rail journey across alpine passes into Interlaken.",
        },
        {
          day_number: 4,
          title: "Jungfrau Region Leisure Day",
          description:
            "Explore Grindelwald, Lauterbrunnen waterfalls, or optional Jungfraujoch excursion.",
        },
        {
          day_number: 5,
          title: "Zermatt & Matterhorn Views",
          description:
            "Scenic rail trip to car-free Zermatt beneath the Matterhorn peak.",
        },
        {
          day_number: 6,
          title: "Return to Zurich",
          description:
            "Train back to Zurich with evening stroll through the Old Town.",
        },
        {
          day_number: 7,
          title: "Departure from Zurich",
          description: "Breakfast and rail transfer to Zurich Airport.",
        },
      ],
    };

    const rowsToInsert: Array<{
      package_id: string;
      day_number: number;
      title: string;
      description: string;
      image_url: string | null;
    }> = [];

    for (const [slug, days] of Object.entries(itinerariesBySlug)) {
      const pkg = packageBySlug.get(slug);
      if (!pkg) continue;
      for (const day of days) {
        rowsToInsert.push({
          package_id: pkg.id,
          day_number: day.day_number,
          title: day.title,
          description: day.description,
          image_url: pkg.image_url,
        });
      }
    }

    if (rowsToInsert.length > 0) {
      await trx("package_itineraries")
        .insert(rowsToInsert)
        .onConflict(["package_id", "day_number"])
        .ignore();
    }
  });
}
