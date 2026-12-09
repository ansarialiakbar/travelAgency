export interface NavLink {
  label: string;
  href: string;
}

/**
 * Central site and WhatsApp configuration.
 * Update `whatsappNumber` here when handing this template over to a real client.
 */
export const SITE_CONFIG = {
  agencyName: "ExploreWorld Travels",
  tagline: "Curated Domestic & International Holidays",
  description:
    "ExploreWorld Travels is a fictional demonstration travel agency showcasing thoughtfully planned domestic and international holiday experiences.",
  /**
   * International phone number format for WhatsApp wa.me links:
   * Country code + number with NO '+' sign, spaces, or dashes.
   * Example for India (+91 98765 43210): "919876543210"
   * Placeholder number — replace with your real business WhatsApp number.
   */
  whatsappNumber: "917760793099",
  demoContact: {
    phoneDisplay: "+91 98765 43210 (Demo)",
    email: "hello@exploreworld-demo.example",
    address: "402 Horizon Plaza, MG Road, Bengaluru 560001 (Demo Address)",
    hours: "Mon - Sat: 10:00 AM - 7:00 PM IST",
  },
  demoNotice:
    "Illustrative Demo Content: Package prices, sample itineraries, testimonials, and contact details are fictional examples for portfolio demonstration and are subject to confirmation.",
  navLinks: [
    { label: "Home", href: "/#home" },
    { label: "Destinations", href: "/#destinations" },
    { label: "Tour Packages", href: "/#packages" },
    { label: "About Us", href: "/#about" },
    { label: "Contact", href: "/#contact" },
  ] satisfies NavLink[],
} as const;
