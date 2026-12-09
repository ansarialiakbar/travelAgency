import { Info } from "lucide-react";
import { getPublicPackages, getPublicSettings } from "@/lib/public-api";
import { PackageCard } from "@/components/ui/package-card";

export async function PackagesSection() {
  const [packages, settings] = await Promise.all([
    getPublicPackages({ featured: true }),
    getPublicSettings(),
  ]);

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

        {packages.length === 0 ? (
          <p className="mt-10 rounded-xl border border-border-subtle bg-canvas p-8 text-center text-sm text-ink-muted">
            Tour packages are currently being updated. Contact us on WhatsApp for
            bespoke itineraries.
          </p>
        ) : (
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {packages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                tourPackage={pkg}
                whatsappNumber={settings.whatsappNumber}
                agencyName={settings.agencyName}
              />
            ))}
          </div>
        )}

        {settings.demoNotice && (
          <div className="mt-8 flex items-start gap-3 rounded-xl border border-border-subtle bg-canvas p-4 text-xs leading-relaxed text-ink-muted sm:items-center">
            <Info className="h-4 w-4 shrink-0 text-teal-dark" aria-hidden="true" />
            <p>{settings.demoNotice}</p>
          </div>
        )}
      </div>
    </section>
  );
}
