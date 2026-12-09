import { DESTINATIONS } from "@/data/destinations";
import { DestinationCard } from "@/components/ui/destination-card";

export function DestinationsSection() {
  return (
    <section id="destinations" className="bg-canvas py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {DESTINATIONS.map((destination) => (
            <DestinationCard key={destination.id} destination={destination} />
          ))}
        </div>
      </div>
    </section>
  );
}
