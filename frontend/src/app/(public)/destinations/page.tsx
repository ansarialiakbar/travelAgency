import { Suspense } from "react";
import type { Metadata } from "next";
import { fetchPublicDestinations } from "@/lib/public-api";
import { DestinationCard } from "@/components/ui/destination-card";
import {
  CardGridSkeleton,
  PublicEmptyState,
  PublicErrorState,
} from "@/components/ui/public-states";

export const metadata: Metadata = {
  title: "Destinations",
  description:
    "Explore curated domestic and international holiday destinations planned by ExploreWorld Travels.",
  openGraph: {
    title: "Explore Destinations | ExploreWorld Travels",
    description:
      "Browse handpicked travel destinations with curated packages and custom itinerary support.",
  },
  alternates: {
    canonical: "/destinations",
  },
};

async function DestinationsListContent() {
  const { ok, destinations, error } = await fetchPublicDestinations();

  if (!ok) {
    return (
      <PublicErrorState
        title="Could not load destinations"
        message={error ?? "Please try again shortly."}
      />
    );
  }

  if (destinations.length === 0) {
    return (
      <PublicEmptyState
        title="No published destinations available"
        description="We are currently updating our destination catalog. Reach out to our travel planners for custom trip planning."
        actionLabel="Contact Travel Planners"
        actionHref="/contact"
      />
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {destinations.map((destination) => (
        <DestinationCard key={destination.id} destination={destination} />
      ))}
    </div>
  );
}

export default function DestinationsPage() {
  return (
    <div className="bg-canvas py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
            All Destinations
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            Handpicked Destinations Around the World
          </h1>
          <p className="mt-3 text-base text-ink-muted">
            Select a destination to explore curated itineraries, travel highlights,
            and starting holiday prices.
          </p>
        </div>

        <div className="mt-10">
          <Suspense fallback={<CardGridSkeleton columns={4} count={4} />}>
            <DestinationsListContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
