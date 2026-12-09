import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { fetchPublicPackages, fetchPublicSettings } from "@/lib/public-api";
import { PackageCard } from "@/components/ui/package-card";
import {
  PublicEmptyState,
  PublicErrorState,
} from "@/components/ui/public-states";

export async function PackagesSection() {
  const [packagesRes, settingsRes] = await Promise.all([
    fetchPublicPackages({ featured: true, limit: 6 }),
    fetchPublicSettings(),
  ]);

  const settings = settingsRes.settings;

  return (
    <section
      id="packages"
      className="border-y border-border-subtle bg-surface py-16 sm:py-20"
    >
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
              Multi-day packages crafted for couples, families, and small groups.
              View full itineraries or tap Enquire Now to chat directly on
              WhatsApp.
            </p>
          </div>

          <Link
            href="/packages"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal transition-colors hover:text-teal-dark"
          >
            <span>Browse All Packages</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10">
          {!packagesRes.ok ? (
            <PublicErrorState
              title="Could not load tour packages"
              message={packagesRes.error ?? "Please try again shortly."}
            />
          ) : packagesRes.packages.length === 0 ? (
            <PublicEmptyState
              title="No featured tour packages available"
              description="Our travel planners are updating itineraries. Contact us directly for custom holiday options."
              actionLabel="Request a Custom Quote"
              actionHref="/contact"
            />
          ) : (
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
          )}
        </div>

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
