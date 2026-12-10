import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, MapPin, X } from "lucide-react";
import {
  fetchPublicDestinations,
  fetchPublicPackageBySlug,
  fetchPublicSettings,
} from "@/lib/public-api";
import { buildPackageEnquiryMessage } from "@/lib/whatsapp";
import { EnquiryForm } from "@/components/ui/enquiry-form";
import { PackageGallery } from "@/components/ui/package-gallery";
import {
  CardGridSkeleton,
  PublicErrorState,
} from "@/components/ui/public-states";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await fetchPublicPackageBySlug(slug);

  if (!result.ok || !result.pkg) {
    return {
      title: "Tour Package",
    };
  }

  const pkg = result.pkg;
  return {
    title: `${pkg.name} (${pkg.duration})`,
    description: pkg.shortDescription ?? pkg.description,
    openGraph: {
      title: `${pkg.name} | ExploreWorld Travels`,
      description: pkg.shortDescription ?? pkg.description,
      images: [{ url: pkg.imageUrl, alt: pkg.imageAlt }],
    },
    alternates: {
      canonical: `/packages/${pkg.slug}`,
    },
  };
}

async function PackageDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [pkgRes, destinationsRes, settingsRes] = await Promise.all([
    fetchPublicPackageBySlug(slug),
    fetchPublicDestinations(),
    fetchPublicSettings(),
  ]);

  if (pkgRes.notFound) {
    notFound();
  }

  if (!pkgRes.ok || !pkgRes.pkg) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <PublicErrorState
          title="Could not load tour package"
          message={pkgRes.error ?? "Please try again shortly."}
        />
      </div>
    );
  }

  const pkg = pkgRes.pkg;
  const settings = settingsRes.settings;

  const whatsappMessage = buildPackageEnquiryMessage(
    pkg.name,
    pkg.duration,
    pkg.priceDisplay,
    settings.agencyName
  );

  return (
    <div className="bg-canvas pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <Link
          href="/packages"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-dark hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to All Tour Packages
        </Link>

        {/* Hero Summary */}
        <div className="mt-5 grid gap-8 rounded-2xl border border-border-subtle bg-surface p-6 shadow-xs lg:grid-cols-12 lg:p-8">
          <div className="lg:col-span-6">
            <PackageGallery
              coverImage={pkg.imageUrl}
              coverAlt={pkg.imageAlt}
              gallery={pkg.gallery}
              packageName={pkg.title ?? pkg.name}
            />
          </div>

          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {pkg.destination ? (
                  <Link
                    href={`/destinations/${pkg.destination.slug}`}
                    className="inline-flex items-center gap-1 rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal-dark hover:bg-teal hover:text-white transition-colors"
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {pkg.destination.name} ({pkg.destination.country})
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal-dark">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {pkg.destinationName}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-3 py-1 text-xs font-medium text-ink-muted border border-border-subtle">
                  <Clock className="h-3.5 w-3.5 text-teal-dark" aria-hidden="true" />
                  {pkg.duration}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                {pkg.title ?? pkg.name}
              </h1>

              <p className="mt-3 text-base leading-relaxed text-ink">
                {pkg.fullDescription ?? pkg.description}
              </p>

              {pkg.highlights.length > 0 && (
                <ul className="mt-5 space-y-2 border-t border-border-subtle pt-4 text-sm text-ink">
                  {pkg.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-5">
              <div>
                <p className="text-xs text-ink-muted">Starting from</p>
                <p className="text-2xl font-bold text-navy">
                  {pkg.priceDisplay}
                  <span className="text-xs font-normal text-ink-muted"> / person*</span>
                </p>
              </div>
              <WhatsAppButton
                message={whatsappMessage}
                phoneNumber={settings.whatsappNumber}
                label="Enquire on WhatsApp"
              />
            </div>
          </div>
        </div>

        {/* Itinerary & Inclusions / Exclusions */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-8 lg:col-span-7">
            {pkg.itinerary.length > 0 && (
              <section className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
                <h2 className="text-xl font-bold text-navy">
                  Day-by-Day Itinerary
                </h2>
                <ol className="mt-5 space-y-5">
                  {pkg.itinerary.map((item) => (
                    <li
                      key={`${item.day}-${item.title}`}
                      className="rounded-xl border border-border-subtle bg-canvas p-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-teal-dark">
                        Day {item.day}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-navy">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                        {item.description}
                      </p>
                      {item.imageUrl && (
                        <div className="mt-3 overflow-hidden rounded-lg border border-border-subtle bg-surface">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.imageUrl}
                            alt={`Day ${item.day}: ${item.title}`}
                            className="h-44 w-full object-cover sm:h-52"
                          />
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {(pkg.inclusions.length > 0 || pkg.exclusions.length > 0) && (
              <div className="grid gap-6 sm:grid-cols-2">
                {pkg.inclusions.length > 0 && (
                  <section className="rounded-2xl border border-border-subtle bg-surface p-6">
                    <h2 className="text-base font-bold text-navy">
                      Inclusions
                    </h2>
                    <ul className="mt-3 space-y-2 text-sm text-ink">
                      {pkg.inclusions.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {pkg.exclusions.length > 0 && (
                  <section className="rounded-2xl border border-border-subtle bg-surface p-6">
                    <h2 className="text-base font-bold text-navy">
                      Exclusions
                    </h2>
                    <ul className="mt-3 space-y-2 text-sm text-ink-muted">
                      {pkg.exclusions.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <EnquiryForm
              destinations={destinationsRes.destinations}
              defaultDestination={pkg.destinationName}
              packageId={pkg.id}
              packageName={pkg.name}
              whatsappNumber={settings.whatsappNumber}
              agencyName={settings.agencyName}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PackageDetailPage({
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
      <PackageDetailContent params={params} />
    </Suspense>
  );
}
