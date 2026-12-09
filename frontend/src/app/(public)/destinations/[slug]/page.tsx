import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, MapPin } from "lucide-react";
import {
  fetchPublicDestinationBySlug,
  fetchPublicSettings,
} from "@/lib/public-api";
import { buildDestinationEnquiryMessage } from "@/lib/whatsapp";
import { PackageCard } from "@/components/ui/package-card";
import {
  CardGridSkeleton,
  PublicEmptyState,
  PublicErrorState,
} from "@/components/ui/public-states";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await fetchPublicDestinationBySlug(slug);

  if (!result.ok || !result.destination) {
    return {
      title: "Destination",
    };
  }

  const dest = result.destination;
  return {
    title: `${dest.name} (${dest.country}) Holidays`,
    description: dest.description,
    openGraph: {
      title: `${dest.name} Tour Packages | ExploreWorld Travels`,
      description: dest.tagline,
      images: [{ url: dest.imageUrl, alt: dest.imageAlt }],
    },
    alternates: {
      canonical: `/destinations/${dest.slug}`,
    },
  };
}

async function DestinationDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [destRes, settingsRes] = await Promise.all([
    fetchPublicDestinationBySlug(slug),
    fetchPublicSettings(),
  ]);

  if (destRes.notFound) {
    notFound();
  }

  if (!destRes.ok || !destRes.destination) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <PublicErrorState
          title="Could not load destination"
          message={destRes.error ?? "Please try again shortly."}
        />
      </div>
    );
  }

  const destination = destRes.destination;
  const packages = destRes.packages;
  const settings = settingsRes.settings;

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
            href="/destinations"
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

      {/* Overview & Highlights */}
      <div className="mx-auto mt-10 max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
          <h2 className="text-xl font-bold text-navy">
            About {destination.name}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink">
            {destination.description}
          </p>

          {destination.highlights && destination.highlights.length > 0 && (
            <ul className="mt-5 grid gap-2.5 border-t border-border-subtle pt-5 text-sm text-ink sm:grid-cols-2 lg:grid-cols-3">
              {destination.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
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
              href="/contact"
              className="text-sm font-semibold text-teal hover:text-teal-dark"
            >
              Request Custom Itinerary &rarr;
            </Link>
          </div>

          {packages.length === 0 ? (
            <div className="mt-6">
              <PublicEmptyState
                title={`No packages published for ${destination.name} yet`}
                description="Message us directly or submit an enquiry for a tailor-made holiday itinerary."
                actionLabel="Plan Custom Trip"
                actionHref="/contact"
              />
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
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <CardGridSkeleton columns={2} count={2} />
        </div>
      }
    >
      <DestinationDetailContent params={params} />
    </Suspense>
  );
}
