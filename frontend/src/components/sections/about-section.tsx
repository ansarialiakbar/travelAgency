import { CheckCircle2, Globe2 } from "lucide-react";
import { ABOUT_CONTENT } from "@/data/agency";

interface AboutSectionProps {
  agencyName?: string | null;
  tagline?: string | null;
  aboutDescription?: string | null;
  demoNotice?: string | null;
}

export function AboutSection({
  agencyName,
  tagline,
  aboutDescription,
  demoNotice,
}: AboutSectionProps) {
  const customParagraphs = aboutDescription?.trim()
    ? aboutDescription
        .trim()
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const paragraphs =
    customParagraphs.length > 0 ? customParagraphs : ABOUT_CONTENT.paragraphs;

  const eyebrow = agencyName?.trim()
    ? `About ${agencyName.trim()}`
    : ABOUT_CONTENT.eyebrow;

  const subtitle = demoNotice?.trim()
    ? "Demo agency showcase profile"
    : tagline?.trim() || "Curated holiday planning";

  return (
    <section id="about" className="border-y border-border-subtle bg-surface py-16 sm:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
        {/* Story Column */}
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
            {eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            {ABOUT_CONTENT.heading}
          </h2>

          <div className="mt-5 space-y-4 text-base leading-relaxed text-ink">
            {paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap gap-4">
            <a
              href="#contact"
              className="inline-flex items-center justify-center rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-light"
            >
              Speak With Us
            </a>
            <a
              href="#packages"
              className="inline-flex items-center justify-center rounded-lg border border-border-subtle bg-canvas px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-teal hover:text-teal-dark"
            >
              View Sample Packages
            </a>
          </div>
        </div>

        {/* Highlights Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-border-subtle bg-canvas p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-white">
                <Globe2 className="h-5 w-5 text-teal-soft" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-bold text-navy">
                  How We Approach Every Trip
                </h3>
                <p className="text-xs text-ink-muted">{subtitle}</p>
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
