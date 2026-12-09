import { TESTIMONIALS } from "@/data/agency";
import { DESTINATIONS } from "@/data/destinations";
import { TOUR_PACKAGES } from "@/data/packages";
import { SITE_CONFIG } from "@/lib/config";
import type {
  DestinationRecord,
  SiteSettingsRecord,
  TestimonialRecord,
  TourPackageRecord,
} from "@/types/api";

const BACKEND_API_BASE = `${
  process.env.BACKEND_INTERNAL_URL || "http://localhost:4000"
}/api/v1`;

async function fetchPublicJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${BACKEND_API_BASE}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export const FALLBACK_SETTINGS: SiteSettingsRecord = {
  id: "fallback",
  key: "general",
  agencyName: SITE_CONFIG.agencyName,
  tagline: SITE_CONFIG.tagline,
  description: SITE_CONFIG.description,
  whatsappNumber: SITE_CONFIG.whatsappNumber,
  phoneDisplay: SITE_CONFIG.demoContact.phoneDisplay,
  email: SITE_CONFIG.demoContact.email,
  address: SITE_CONFIG.demoContact.address,
  businessHours: SITE_CONFIG.demoContact.hours,
  demoNotice: SITE_CONFIG.demoNotice,
  updatedAt: "",
};

const FALLBACK_DESTINATIONS: DestinationRecord[] = DESTINATIONS.map((d, idx) => ({
  id: d.id,
  slug: d.id,
  name: d.name,
  country: d.country,
  tagline: d.tagline,
  description: d.description,
  imageUrl: d.image,
  imagePublicId: null,
  imageAlt: d.imageAlt,
  startingPrice: 0,
  startingPriceLabel: d.startingPriceLabel,
  isFeatured: true,
  isActive: true,
  displayOrder: idx + 1,
  createdAt: "",
  updatedAt: "",
}));

const FALLBACK_PACKAGES: TourPackageRecord[] = TOUR_PACKAGES.map((p, idx) => ({
  id: p.id,
  destinationId: null,
  slug: p.slug,
  name: p.name,
  destinationName: p.destination,
  duration: p.duration,
  startingPrice: p.startingPrice,
  priceDisplay: p.priceDisplay,
  description: p.description,
  highlights: p.highlights,
  itinerary: [],
  inclusions: [],
  exclusions: [],
  imageUrl: p.image,
  imagePublicId: null,
  imageAlt: p.imageAlt,
  isFeatured: true,
  isActive: true,
  displayOrder: idx + 1,
  createdAt: "",
  updatedAt: "",
}));

const FALLBACK_TESTIMONIALS: TestimonialRecord[] = TESTIMONIALS.map((t, idx) => ({
  id: t.id,
  name: t.name,
  location: t.location,
  trip: t.trip,
  quote: t.quote,
  rating: t.rating,
  isFeatured: true,
  isActive: true,
  displayOrder: idx + 1,
  createdAt: "",
  updatedAt: "",
}));

export async function getPublicSettings(): Promise<SiteSettingsRecord> {
  const res = await fetchPublicJson<{
    success?: boolean;
    data?: SiteSettingsRecord;
    settings?: SiteSettingsRecord;
  }>("/settings/public");

  return res?.data ?? res?.settings ?? FALLBACK_SETTINGS;
}

export async function getPublicDestinations(options?: {
  featured?: boolean;
}): Promise<DestinationRecord[]> {
  const query = options?.featured ? "?featured=true" : "";
  const res = await fetchPublicJson<{
    success?: boolean;
    data?: DestinationRecord[];
    destinations?: DestinationRecord[];
  }>(`/destinations${query}`);

  return res?.data ?? res?.destinations ?? FALLBACK_DESTINATIONS;
}

export async function getPublicDestinationBySlug(slug: string): Promise<{
  destination: DestinationRecord;
  packages: TourPackageRecord[];
} | null> {
  const res = await fetchPublicJson<{
    success?: boolean;
    data?: {
      destination: DestinationRecord;
      packages: TourPackageRecord[];
    };
    destination?: DestinationRecord;
    packages?: TourPackageRecord[];
  }>(`/destinations/${encodeURIComponent(slug)}`);

  if (res?.data?.destination) {
    return {
      destination: res.data.destination,
      packages: res.data.packages ?? [],
    };
  }

  if (res?.destination) {
    return { destination: res.destination, packages: res.packages ?? [] };
  }

  const fallbackDest = FALLBACK_DESTINATIONS.find((d) => d.slug === slug);
  if (!fallbackDest) return null;

  return {
    destination: fallbackDest,
    packages: FALLBACK_PACKAGES.filter(
      (p) => p.destinationName.toLowerCase() === fallbackDest.name.toLowerCase()
    ),
  };
}

export async function getPublicPackages(options?: {
  featured?: boolean;
  destination?: string;
}): Promise<TourPackageRecord[]> {
  const params = new URLSearchParams();
  if (options?.featured) params.set("featured", "true");
  if (options?.destination) params.set("destination", options.destination);
  const query = params.toString() ? `?${params.toString()}` : "";

  const res = await fetchPublicJson<{
    success?: boolean;
    data?: TourPackageRecord[];
    packages?: TourPackageRecord[];
  }>(`/packages${query}`);

  return res?.data ?? res?.packages ?? FALLBACK_PACKAGES;
}

export async function getPublicPackageBySlug(
  slug: string
): Promise<TourPackageRecord | null> {
  const res = await fetchPublicJson<{
    success?: boolean;
    data?: TourPackageRecord;
    package?: TourPackageRecord;
  }>(`/packages/${encodeURIComponent(slug)}`);

  if (res?.data) {
    return res.data;
  }

  if (res?.package) {
    return res.package;
  }

  return FALLBACK_PACKAGES.find((p) => p.slug === slug) ?? null;
}

export async function getPublicTestimonials(options?: {
  featured?: boolean;
}): Promise<TestimonialRecord[]> {
  const query = options?.featured ? "?featured=true" : "";
  const res = await fetchPublicJson<{
    success?: boolean;
    data?: TestimonialRecord[];
    testimonials?: TestimonialRecord[];
  }>(`/testimonials${query}`);

  return res?.data ?? res?.testimonials ?? FALLBACK_TESTIMONIALS;
}
