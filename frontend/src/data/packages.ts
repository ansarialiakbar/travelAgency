import type { TourPackage } from "@/types";

export const TOUR_PACKAGES: TourPackage[] = [
  {
    id: "kashmir-escape",
    slug: "kashmir-escape",
    name: "Kashmir Escape",
    destination: "Kashmir",
    duration: "5 Days / 4 Nights",
    startingPrice: 18999,
    priceDisplay: "₹18,999",
    description:
      "A relaxing valley getaway covering Srinagar houseboats, Gulmarg gondola viewpoints, and scenic Pahalgam excursions.",
    highlights: [
      "1 Night Dal Lake Houseboat Stay",
      "Gulmarg & Pahalgam Day Trips",
      "Private Sightseeing Transfers",
    ],
    image: "/images/dest-kashmir.jpg",
    imageAlt: "Scenic view of Dal Lake and mountain ranges in Kashmir",
  },
  {
    id: "bali-paradise",
    slug: "bali-paradise",
    name: "Bali Paradise",
    destination: "Bali",
    duration: "6 Days / 5 Nights",
    startingPrice: 42999,
    priceDisplay: "₹42,999",
    description:
      "Balanced tropical retreat pairing Ubud's cultural heartland with coastal resorts, temple tours, and island hopping.",
    highlights: [
      "Ubud & Seminyak Resort Stays",
      "Tanah Lot & Uluwatu Temple Tours",
      "Nusa Penida Day Excursion",
    ],
    image: "/images/dest-bali.jpg",
    imageAlt: "Traditional Balinese lakeside temple surrounded by calm water",
  },
  {
    id: "dubai-experience",
    slug: "dubai-experience",
    name: "Dubai Experience",
    destination: "Dubai",
    duration: "5 Days / 4 Nights",
    startingPrice: 35999,
    priceDisplay: "₹35,999",
    description:
      "Curated city-and-desert itinerary featuring Burj Khalifa observation views, Marina dhow cruise, and BBQ desert safari.",
    highlights: [
      "Half-Day Modern Dubai City Tour",
      "Desert Safari with BBQ Dinner",
      "Dubai Marina Dhow Cruise",
    ],
    image: "/images/dest-dubai.jpg",
    imageAlt: "Modern skyscrapers and waterfront lights in Dubai",
  },
  {
    id: "switzerland-explorer",
    slug: "switzerland-explorer",
    name: "Switzerland Explorer",
    destination: "Switzerland",
    duration: "7 Days / 6 Nights",
    startingPrice: 89999,
    priceDisplay: "₹89,999",
    description:
      "An unforgettable European alpine circuit featuring Swiss rail passes, Mount Titlis snow excursions, and lakeside towns.",
    highlights: [
      "Lucerne, Interlaken & Zurich",
      "Swiss Travel Pass Included",
      "Mount Titlis Cable Car Excursion",
    ],
    image: "/images/dest-switzerland.jpg",
    imageAlt: "Alpine peaks and valley scenery in Switzerland",
  },
];
