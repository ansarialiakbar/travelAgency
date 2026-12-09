import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Clock } from "lucide-react";
import { SITE_CONFIG } from "@/lib/config";
import { buildPackageEnquiryMessage } from "@/lib/whatsapp";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";
import type { TourPackageRecord } from "@/types/api";

interface PackageCardProps {
  tourPackage: TourPackageRecord;
  whatsappNumber?: string;
  agencyName?: string;
}

export function PackageCard({
  tourPackage,
  whatsappNumber = SITE_CONFIG.whatsappNumber,
  agencyName = SITE_CONFIG.agencyName,
}: PackageCardProps) {
  const enquiryMessage = buildPackageEnquiryMessage(
    tourPackage.name,
    tourPackage.duration,
    tourPackage.priceDisplay,
    agencyName
  );

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/packages/${tourPackage.slug}`}
        className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 block"
      >
        <Image
          src={tourPackage.imageUrl}
          alt={tourPackage.imageAlt}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover transition-transform duration-300 hover:scale-105"
        />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-navy/90 px-2.5 py-1 text-xs font-medium text-white">
          <Clock className="h-3.5 w-3.5 text-teal-soft" aria-hidden="true" />
          {tourPackage.duration}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-dark">
              {tourPackage.destinationName}
            </p>
            <h3 className="mt-0.5 text-xl font-bold text-navy">
              <Link
                href={`/packages/${tourPackage.slug}`}
                className="hover:text-teal-dark transition-colors"
              >
                {tourPackage.name}
              </Link>
            </h3>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-ink-muted">Starting from</p>
            <p className="text-lg font-bold text-navy">
              {tourPackage.priceDisplay}
              <span className="text-xs font-normal text-ink-muted"> / person*</span>
            </p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink">
          {tourPackage.description}
        </p>

        <ul className="mt-4 space-y-2 border-t border-border-subtle pt-4 text-sm text-ink-muted">
          {tourPackage.highlights.map((highlight) => (
            <li key={highlight} className="flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center">
          <WhatsAppButton
            message={enquiryMessage}
            phoneNumber={whatsappNumber}
            label="Enquire Now"
            ariaLabel={`Enquire Now on WhatsApp about ${tourPackage.name}`}
            className="flex-1"
          />
          <Link
            href={`/packages/${tourPackage.slug}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-teal hover:text-teal-dark"
          >
            <span>View Details</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
