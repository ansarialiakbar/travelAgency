import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  fetchPublicDestinations,
  fetchPublicPackages,
  fetchPublicSettings,
} from "@/lib/public-api";
import { PackagesFilterBar } from "@/components/sections/packages-filter-bar";
import { PackageCard } from "@/components/ui/package-card";
import {
  CardGridSkeleton,
  PublicEmptyState,
  PublicErrorState,
} from "@/components/ui/public-states";

export const metadata: Metadata = {
  title: "Tour Packages",
  description:
    "Browse curated domestic and international tour packages by destination, budget, and duration.",
  openGraph: {
    title: "Tour Packages | ExploreWorld Travels",
    description:
      "Search and filter curated holiday itineraries with transparent pricing and day-by-day plans.",
  },
  alternates: {
    canonical: "/packages",
  },
};

interface PackagesSearchParams {
  search?: string;
  destination?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: string;
}

function buildPageHref(
  params: PackagesSearchParams,
  targetPage: number
): string {
  const sp = new URLSearchParams();
  if (params.search) sp.set("search", params.search);
  if (params.destination) sp.set("destination", params.destination);
  if (params.minPrice) sp.set("minPrice", params.minPrice);
  if (params.maxPrice) sp.set("maxPrice", params.maxPrice);
  sp.set("page", String(targetPage));
  return `/packages?${sp.toString()}`;
}

async function PackagesExplorerContent({
  searchParams,
}: {
  searchParams: Promise<PackagesSearchParams>;
}) {
  const sp = await searchParams;
  const search = sp.search?.trim() || undefined;
  const destination = sp.destination?.trim() || undefined;
  const minPrice =
    sp.minPrice && !Number.isNaN(Number(sp.minPrice))
      ? Number(sp.minPrice)
      : undefined;
  const maxPrice =
    sp.maxPrice && !Number.isNaN(Number(sp.maxPrice))
      ? Number(sp.maxPrice)
      : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const [packagesRes, destinationsRes, settingsRes] = await Promise.all([
    fetchPublicPackages({
      search,
      destination,
      minPrice,
      maxPrice,
      page,
      limit: 6,
    }),
    fetchPublicDestinations(),
    fetchPublicSettings(),
  ]);

  const settings = settingsRes.settings;

  return (
    <div className="space-y-8">
      <PackagesFilterBar
        destinations={destinationsRes.destinations}
        initialSearch={search ?? ""}
        initialDestination={destination ?? ""}
        initialMinPrice={minPrice !== undefined ? String(minPrice) : ""}
        initialMaxPrice={maxPrice !== undefined ? String(maxPrice) : ""}
      />

      {!packagesRes.ok ? (
        <PublicErrorState
          title="Could not load tour packages"
          message={packagesRes.error ?? "Please adjust your filters or try again."}
        />
      ) : packagesRes.packages.length === 0 ? (
        <PublicEmptyState
          title="No tour packages matched your filters"
          description="Try clearing your search or price filters, or contact our team for a custom itinerary."
          actionLabel="View All Packages"
          actionHref="/packages"
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <p>
              Showing <strong>{packagesRes.packages.length}</strong> of{" "}
              <strong>{packagesRes.meta.total}</strong> published packages
            </p>
            <p>
              Page {packagesRes.meta.page} of {packagesRes.meta.totalPages}
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            {packagesRes.packages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                tourPackage={pkg}
                whatsappNumber={settings.whatsappNumber}
                agencyName={settings.agencyName}
              />
            ))}
          </div>

          {packagesRes.meta.totalPages > 1 && (
            <nav
              aria-label="Packages pagination"
              className="flex items-center justify-center gap-3 pt-4"
            >
              {packagesRes.meta.page > 1 ? (
                <Link
                  href={buildPageHref(sp, packagesRes.meta.page - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-navy hover:border-teal"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-slate-400">
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </span>
              )}

              <span className="text-sm font-medium text-ink-muted">
                Page {packagesRes.meta.page} / {packagesRes.meta.totalPages}
              </span>

              {packagesRes.meta.page < packagesRes.meta.totalPages ? (
                <Link
                  href={buildPageHref(sp, packagesRes.meta.page + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-navy hover:border-teal"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-slate-400">
                  Next
                  <ChevronRight className="h-4 w-4" />
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<PackagesSearchParams>;
}) {
  return (
    <div className="bg-canvas py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
            Tour Packages
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            Curated Holiday Packages
          </h1>
          <p className="mt-3 text-base text-ink-muted">
            Search by keyword, filter by destination or budget, and view full
            day-by-day itineraries.
          </p>
        </div>

        <div className="mt-8">
          <Suspense fallback={<CardGridSkeleton columns={2} count={4} />}>
            <PackagesExplorerContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
