import type { BenefitItem, Testimonial } from "@/types";

export const BENEFITS: BenefitItem[] = [
  {
    id: "personalized-planning",
    title: "Personalized Travel Planning",
    description:
      "Itineraries tailored around your travel pace, preferred hotel category, and family or couple priorities.",
    iconName: "compass",
  },
  {
    id: "curated-packages",
    title: "Carefully Selected Packages",
    description:
      "Well-balanced routes combining must-see landmarks, comfortable transfers, and time to relax at each stop.",
    iconName: "sparkles",
  },
  {
    id: "transparent-pricing",
    title: "Transparent Pricing",
    description:
      "Clear day-by-day inclusions and exclusions shared upfront so you know what your trip covers before booking.",
    iconName: "badge-indian-rupee",
  },
  {
    id: "dedicated-assistance",
    title: "Dedicated Travel Assistance",
    description:
      "Direct, responsive coordination on WhatsApp from initial trip planning through to your safe return home.",
    iconName: "headphones",
  },
];

export const ABOUT_CONTENT = {
  eyebrow: "About Us",
  heading: "Thoughtful Holiday Planning Built Around Real Travellers",
  paragraphs: [
    "ExploreWorld Travels is a fictional demonstration travel agency designed to showcase how modern holiday planners present customized domestic and international trips online.",
    "Whether it is a relaxing houseboat stay in Kashmir, a villa getaway in Bali, a family holiday in Dubai, or a scenic rail circuit through Switzerland, the focus is on clear communication, practical pacing, and reliable on-ground logistics.",
  ],
  pillars: [
    {
      title: "Domestic & International Focus",
      detail: "Curated holiday ideas across popular Indian and global leisure destinations.",
    },
    {
      title: "Flexible Customizations",
      detail: "Easily adjust travel dates, hotel tiers, and sightseeing pace before finalizing.",
    },
    {
      title: "Direct WhatsApp Consultation",
      detail: "Quick, personal itinerary discussions without complex multi-step portals.",
    },
  ],
};

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "demo-review-1",
    name: "Aarav Mehta",
    location: "Pune",
    trip: "Kashmir Escape (Demo)",
    quote:
      "Everything from our Srinagar airport pickup to the Gulmarg day trip was paced comfortably for our parents. Having clear communication on WhatsApp made planning effortless.",
    rating: 5,
  },
  {
    id: "demo-review-2",
    name: "Neha & Rohan Kapoor",
    location: "Bengaluru",
    trip: "Bali Paradise (Demo)",
    quote:
      "Splitting our stay between quiet Ubud greenery and the Seminyak coast gave us the exact mix of culture and relaxation we wanted without feeling rushed.",
    rating: 5,
  },
  {
    id: "demo-review-3",
    name: "Siddharth Nair",
    location: "Mumbai",
    trip: "Switzerland Explorer (Demo)",
    quote:
      "The rail pass connections between Lucerne and Interlaken were straightforward, and the itinerary recommendations helped us make the most of every alpine day.",
    rating: 5,
  },
];
