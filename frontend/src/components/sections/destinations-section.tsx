import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fetchPublicDestinations } from "@/lib/public-api";
import { DestinationCard } from "@/components/ui/destination-card";
import {
  PublicEmptyState,
  PublicErrorState,
} from "@/components/ui/public-states";

export async function DestinationsSection() {
  const { ok, destinations, error } = await fetchPublicDestinations({
    featured: true,
  });

  return (
    <section id="destinations" className="bg-canvas py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
              Popular Destinations
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Handpicked Places Worth Exploring
            </h2>
            <p className="mt-3 text-base text-ink-muted">
              From tranquil Himalayan lakes to tropical islands and European alpine
              towns, choose the setting for your next holiday.
            </p>
          </div>

          <Link
            href="/destinations"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal transition-colors hover:text-teal-dark"
          >
            <span>View All Destinations</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10">
          {!ok ? (
            <PublicErrorState
              title="Could not load destinations"
              message={error ?? "Please try again shortly."}
            />
          ) : destinations.length === 0 ? (
            <PublicEmptyState
              title="No featured destinations yet"
              description="New destinations are being curated. Check back soon or explore our custom trip enquiry."
              actionLabel="Plan a Custom Trip"
              actionHref="/contact"
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {destinations.map((destination) => (
                <DestinationCard key={destination.id} destination={destination} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
