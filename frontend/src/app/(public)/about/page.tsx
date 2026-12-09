import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, Globe2 } from "lucide-react";
import { ABOUT_CONTENT } from "@/data/agency";
import { fetchPublicSettings } from "@/lib/public-api";
import { WhyChooseUs } from "@/components/sections/why-choose-us";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn how ExploreWorld Travels plans personalized domestic and international holidays with transparent pricing and dedicated WhatsApp support.",
  openGraph: {
    title: "About ExploreWorld Travels",
    description:
      "Thoughtful holiday planning built around real travellers across India and international destinations.",
  },
  alternates: {
    canonical: "/about",
  },
};

async function AboutContentLive() {
  const { settings } = await fetchPublicSettings();
  const leadParagraph =
    settings.aboutDescription ||
    settings.description ||
    ABOUT_CONTENT.paragraphs[0];

  return (
    <section className="border-b border-border-subtle bg-surface py-14 sm:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
            About {settings.agencyName}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            {ABOUT_CONTENT.heading}
          </h1>

          <div className="mt-5 space-y-4 text-base leading-relaxed text-ink">
            <p>{leadParagraph}</p>
            <p>{ABOUT_CONTENT.paragraphs[1]}</p>
          </div>

          <div className="mt-7 flex flex-wrap gap-4">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-light"
            >
              Speak With Us
            </Link>
            <Link
              href="/packages"
              className="inline-flex items-center justify-center rounded-lg border border-border-subtle bg-canvas px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-teal hover:text-teal-dark"
            >
              Browse Tour Packages
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-border-subtle bg-canvas p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-white">
                <Globe2 className="h-5 w-5 text-teal-soft" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-navy">
                  How We Approach Every Trip
                </h2>
                <p className="text-xs text-ink-muted">{settings.tagline}</p>
              </div>
            </div>

            <ul className="mt-6 space-y-5">
              {ABOUT_CONTENT.pillars.map((pillar) => (
                <li key={pillar.title} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-teal"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-navy">
                      {pillar.title}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      {pillar.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <>
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-ink-muted sm:px-6 lg:px-8">
            Loading agency profile...
          </div>
        }
      >
        <AboutContentLive />
      </Suspense>
      <WhyChooseUs />
    </>
  );
}
