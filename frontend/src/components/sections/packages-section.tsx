import { Info } from "lucide-react";
import { TOUR_PACKAGES } from "@/data/packages";
import { PackageCard } from "@/components/ui/package-card";

export function PackagesSection() {
  return (
    <section id="packages" className="border-y border-border-subtle bg-surface py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
              Featured Tour Packages
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Curated Holiday Itineraries
            </h2>
            <p className="mt-3 text-base text-ink-muted">
              Sample multi-day packages crafted for couples, families, and small
              groups. Tap Enquire Now to discuss dates and customizations directly on
              WhatsApp.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {TOUR_PACKAGES.map((pkg) => (
            <PackageCard key={pkg.id} tourPackage={pkg} />
          ))}
        </div>

        {/* Illustrative Pricing & Demo Content Notice */}
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-border-subtle bg-canvas p-4 text-xs leading-relaxed text-ink-muted sm:items-center">
          <Info className="h-4 w-4 shrink-0 text-teal-dark" aria-hidden="true" />
          <p>
            <strong>*Illustrative Demo Information:</strong> All package names,
            itinerary highlights, and starting per-person prices shown above are
            fictional demonstration content for portfolio display and are subject to
            travel dates, availability, and final confirmation.
          </p>
        </div>
      </div>
    </section>
  );
}
