import Image from "next/image";
import { ArrowRight, MapPin } from "lucide-react";

interface HeroSectionProps {
  tagline?: string | null;
  heroTitle?: string | null;
  heroDescription?: string | null;
}

export function HeroSection({
  tagline,
  heroTitle,
  heroDescription,
}: HeroSectionProps) {
  const displayBadge =
    tagline?.trim() || "Tailored Domestic & International Holidays";
  const displayHeading =
    heroTitle?.trim() || "Explore the World, One Journey at a Time.";
  const displayDescription =
    heroDescription?.trim() ||
    "Discover unforgettable destinations, carefully planned holidays, and travel experiences designed around you.";

  return (
    <section
      id="home"
      className="relative isolate flex min-h-[540px] items-center overflow-hidden bg-navy sm:min-h-[600px] lg:min-h-[640px]"
    >
      {/* Background Destination Photography */}
      <Image
        src="/images/hero-destination.jpg"
        alt="Scenic turquoise alpine lake and mountain peaks in Switzerland"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* Readable Dark Navy Gradient Overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-navy/90 via-navy/75 to-navy/40"
      />

      {/* Hero Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-navy/60 px-3.5 py-1.5 text-xs font-medium text-teal-soft">
            <MapPin className="h-3.5 w-3.5 text-teal-soft" aria-hidden="true" />
            <span>{displayBadge}</span>
          </div>

          <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
            {displayHeading}
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
            {displayDescription}
          </p>

          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <a
              href="#packages"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Explore Packages
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <a
              href="#contact"
              className="inline-flex items-center justify-center rounded-lg border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Plan Your Trip
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
