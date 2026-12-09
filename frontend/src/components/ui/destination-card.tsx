import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import type { DestinationRecord } from "@/types/api";

interface DestinationCardProps {
  destination: DestinationRecord;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/destinations/${destination.slug}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 block"
      >
        <Image
          src={destination.imageUrl}
          alt={destination.imageAlt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-navy/85 px-2.5 py-1 text-xs font-medium text-white">
          <MapPin className="h-3 w-3 text-teal-soft" aria-hidden="true" />
          {destination.country}
        </span>
        {destination.packageCount !== undefined && destination.packageCount > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-navy shadow-xs">
            {destination.packageCount}{" "}
            {destination.packageCount === 1 ? "Package" : "Packages"}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold text-navy">
            <Link
              href={`/destinations/${destination.slug}`}
              className="hover:text-teal-dark transition-colors"
            >
              {destination.name}
            </Link>
          </h3>
          <span className="text-xs font-semibold text-teal-dark">
            {destination.startingPriceLabel}*
          </span>
        </div>

        <p className="mt-1 text-xs font-medium text-ink-muted">
          {destination.tagline}
        </p>

        <p className="mt-3 flex-1 text-sm leading-relaxed text-ink">
          {destination.description}
        </p>

        <div className="mt-5 border-t border-border-subtle pt-4">
          <Link
            href={`/destinations/${destination.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal transition-colors hover:text-teal-dark"
          >
            <span>Explore {destination.name}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
