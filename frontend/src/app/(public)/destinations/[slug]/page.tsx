import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import {
  getPublicDestinationBySlug,
  getPublicSettings,
} from "@/lib/public-api";
import { buildDestinationEnquiryMessage } from "@/lib/whatsapp";
import { PackageCard } from "@/components/ui/package-card";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";

async function DestinationDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([
    getPublicDestinationBySlug(slug),
    getPublicSettings(),
  ]);

  if (!data) {
    notFound();
  }

  const { destination, packages } = data;
  const enquiryMessage = buildDestinationEnquiryMessage(
    destination.name,
    settings.agencyName
  );

  return (
    <div className="bg-canvas pb-16">
      {/* Hero Banner */}
      <section className="relative isolate flex min-h-[360px] items-end overflow-hidden bg-navy sm:min-h-[420px]">
        <Image
          src={destination.imageUrl}
          alt={destination.imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/65 to-navy/30"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            href="/#destinations"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-soft hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Destinations
          </Link>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-teal-soft">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {destination.country}
              </span>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {destination.name}
              </h1>
              <p className="mt-2 text-base text-slate-200">
                {destination.tagline}
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <p className="text-sm font-semibold text-teal-soft">
                {destination.startingPriceLabel}*
              </p>
              <WhatsAppButton
                message={enquiryMessage}
                phoneNumber={settings.whatsappNumber}
                label={`Plan a ${destination.name} Trip`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Overview & Linked Packages */}
      <div className="mx-auto mt-10 max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
          <h2 className="text-xl font-bold text-navy">
            About {destination.name}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink">
            {destination.description}
          </p>
        </div>

        <div>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
                Curated Itineraries
              </p>
              <h2 className="mt-1 text-2xl font-bold text-navy">
                Tour Packages in {destination.name}
              </h2>
            </div>
            <Link
              href="/#contact"
              className="text-sm font-semibold text-teal hover:text-teal-dark"
            >
              Request Custom Itinerary &rarr;
            </Link>
          </div>

          {packages.length === 0 ? (
            <div className="mt-6 rounded-xl border border-border-subtle bg-surface p-8 text-center">
              <p className="text-sm text-ink-muted">
                No pre-built packages are listed for {destination.name} yet.
                Message us on WhatsApp for a custom holiday quote!
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-8 md:grid-cols-2">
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
        </div>
      </div>
    </div>
  );
}

export default function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-ink-muted sm:px-6 lg:px-8">
          Loading destination details...
        </div>
      }
    >
      <DestinationDetailContent params={params} />
    </Suspense>
  );
}
