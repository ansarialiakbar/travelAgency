import { SITE_CONFIG } from "@/lib/config";
import type {
  DestinationRecord,
  PaginationMeta,
  SiteSettingsRecord,
  TestimonialRecord,
  TourPackageRecord,
} from "@/types/api";

const BACKEND_API_BASE = `${
  process.env.BACKEND_INTERNAL_URL || "http://localhost:4000"
}/api/v1`;

interface ApiEnvelope<T, M = Record<string, unknown>> {
  success?: boolean;
  message?: string;
  data?: T;
  meta?: M;
}

type FetchOutcome<T, M = Record<string, unknown>> =
  | { ok: true; status: number; data: T; meta: M }
  | { ok: false; status: number; error: string };

async function fetchPublicEndpoint<T, M = Record<string, unknown>>(
  path: string
): Promise<FetchOutcome<T, M>> {
  try {
    const response = await fetch(`${BACKEND_API_BASE}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    const payload = (await response.json().catch(() => null)) as ApiEnvelope<
      T,
      M
    > | null;

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error:
          payload?.message ||
          `Unable to load content right now (HTTP ${response.status}).`,
      };
    }

    if (!payload || payload.data === undefined) {
      return {
        ok: false,
        status: response.status,
        error: "Unexpected API response format.",
      };
    }

    return {
      ok: true,
      status: response.status,
      data: payload.data,
      meta: (payload.meta ?? {}) as M,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error:
        "Could not connect to the ExploreWorld API server. Please try again.",
    };
  }
}

export const DEFAULT_SHELL_SETTINGS: SiteSettingsRecord = {
  id: "default",
  key: "general",
  agencyName: SITE_CONFIG.agencyName,
  tagline: SITE_CONFIG.tagline,
  description: SITE_CONFIG.description,
  whatsappNumber: SITE_CONFIG.whatsappNumber,
  phoneDisplay: SITE_CONFIG.demoContact.phoneDisplay,
  email: SITE_CONFIG.demoContact.email,
  address: SITE_CONFIG.demoContact.address,
  businessHours: SITE_CONFIG.demoContact.hours,
  aboutDescription: null,
  heroTitle: null,
  heroDescription: null,
  socialLinks: {},
  demoNotice: null,
  updatedAt: "",
};

export async function fetchPublicSettings(): Promise<{
  ok: boolean;
  settings: SiteSettingsRecord;
  error?: string;
}> {
  const result = await fetchPublicEndpoint<SiteSettingsRecord>(
    "/settings/public"
  );

  if (!result.ok) {
    return {
      ok: false,
      settings: DEFAULT_SHELL_SETTINGS,
      error: result.error,
    };
  }

  return {
    ok: true,
    settings: result.data,
  };
}

export async function fetchPublicDestinations(options?: {
  featured?: boolean;
}): Promise<{
  ok: boolean;
  destinations: DestinationRecord[];
  error?: string;
}> {
  const query = options?.featured ? "?featured=true" : "";
  const result = await fetchPublicEndpoint<DestinationRecord[]>(
    `/destinations${query}`
  );

  if (!result.ok) {
    return { ok: false, destinations: [], error: result.error };
  }

  return { ok: true, destinations: result.data };
}

export async function fetchPublicDestinationBySlug(slug: string): Promise<{
  ok: boolean;
  notFound: boolean;
  destination: DestinationRecord | null;
  packages: TourPackageRecord[];
  error?: string;
}> {
  const result = await fetchPublicEndpoint<{
    destination: DestinationRecord;
    packages: TourPackageRecord[];
  }>(`/destinations/${encodeURIComponent(slug)}`);

  if (!result.ok) {
    return {
      ok: false,
      notFound: result.status === 404,
      destination: null,
      packages: [],
      error: result.error,
    };
  }

  return {
    ok: true,
    notFound: false,
    destination: result.data.destination,
    packages: result.data.packages ?? [],
  };
}

export async function fetchPublicPackages(options?: {
  featured?: boolean;
  destination?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}): Promise<{
  ok: boolean;
  packages: TourPackageRecord[];
  meta: PaginationMeta;
  error?: string;
}> {
  const params = new URLSearchParams();
  if (options?.featured !== undefined)
    params.set("featured", String(options.featured));
  if (options?.destination) params.set("destination", options.destination);
  if (options?.search) params.set("search", options.search);
  if (options?.minPrice !== undefined)
    params.set("minPrice", String(options.minPrice));
  if (options?.maxPrice !== undefined)
    params.set("maxPrice", String(options.maxPrice));
  if (options?.page !== undefined) params.set("page", String(options.page));
  if (options?.limit !== undefined) params.set("limit", String(options.limit));

  const query = params.toString() ? `?${params.toString()}` : "";
  const result = await fetchPublicEndpoint<TourPackageRecord[], PaginationMeta>(
    `/packages${query}`
  );

  const fallbackMeta: PaginationMeta = {
    page: options?.page ?? 1,
    limit: options?.limit ?? 20,
    total: 0,
    totalPages: 1,
  };

  if (!result.ok) {
    return {
      ok: false,
      packages: [],
      meta: fallbackMeta,
      error: result.error,
    };
  }

  return {
    ok: true,
    packages: result.data,
    meta: {
      page: result.meta.page ?? fallbackMeta.page,
      limit: result.meta.limit ?? fallbackMeta.limit,
      total: result.meta.total ?? result.data.length,
      totalPages: result.meta.totalPages ?? 1,
    },
  };
}

export async function fetchPublicPackageBySlug(slug: string): Promise<{
  ok: boolean;
  notFound: boolean;
  pkg: TourPackageRecord | null;
  error?: string;
}> {
  const result = await fetchPublicEndpoint<TourPackageRecord>(
    `/packages/${encodeURIComponent(slug)}`
  );

  if (!result.ok) {
    return {
      ok: false,
      notFound: result.status === 404,
      pkg: null,
      error: result.error,
    };
  }

  return { ok: true, notFound: false, pkg: result.data };
}

export async function fetchPublicTestimonials(options?: {
  featured?: boolean;
}): Promise<{
  ok: boolean;
  testimonials: TestimonialRecord[];
  error?: string;
}> {
  const query = options?.featured ? "?featured=true" : "";
  const result = await fetchPublicEndpoint<TestimonialRecord[]>(
    `/testimonials${query}`
  );

  if (!result.ok) {
    return { ok: false, testimonials: [], error: result.error };
  }

  return { ok: true, testimonials: result.data };
}
