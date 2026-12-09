import type { Destination } from "@/types";

export const DESTINATIONS: Destination[] = [
  {
    id: "kashmir",
    name: "Kashmir",
    country: "India",
    tagline: "Valleys, Shikaras & Alpine Meadows",
    description:
      "Glide across tranquil Dal Lake, explore snow-dusted slopes in Gulmarg, and unwind amid Pahalgam's pine-lined rivers.",
    image: "/images/dest-kashmir.jpg",
    imageAlt: "Traditional wooden houseboats moored on calm Dal Lake waters in Srinagar, Kashmir",
    startingPriceLabel: "From ₹18,999",
  },
  {
    id: "bali",
    name: "Bali",
    country: "Indonesia",
    tagline: "Temples, Rice Terraces & Tropical Shores",
    description:
      "Experience serene lakeside temples, Ubud's emerald rice terraces, private pool villas, and golden coastal sunsets.",
    image: "/images/dest-bali.jpg",
    imageAlt: "Pura Ulun Danu Bratan water temple reflecting in Lake Beratan in Bali",
    startingPriceLabel: "From ₹42,999",
  },
  {
    id: "dubai",
    name: "Dubai",
    country: "UAE",
    tagline: "Iconic Skylines & Golden Desert Dunes",
    description:
      "Combine futuristic architecture and waterfront dining with thrilling evening desert safaris and family attractions.",
    image: "/images/dest-dubai.jpg",
    imageAlt: "Dubai skyline and Burj Khalifa illuminated at dusk",
    startingPriceLabel: "From ₹35,999",
  },
  {
    id: "switzerland",
    name: "Switzerland",
    country: "Europe",
    tagline: "Scenic Rail Journeys & Alpine Peaks",
    description:
      "Ride panoramic mountain railways past crystal lakes, historic towns, and glacier peaks across Lucerne, Interlaken, and Zermatt.",
    image: "/images/dest-switzerland.jpg",
    imageAlt: "Snow-covered Matterhorn peak towering above Zermatt in the Swiss Alps",
    startingPriceLabel: "From ₹89,999",
  },
];
