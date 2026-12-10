import { Suspense } from "react";
import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/config";
import { fetchPublicSettings } from "@/lib/public-api";
import { HeroSection } from "@/components/sections/hero-section";
import { DestinationsSection } from "@/components/sections/destinations-section";
import { PackagesSection } from "@/components/sections/packages-section";
import { WhyChooseUs } from "@/components/sections/why-choose-us";
import { AboutSection } from "@/components/sections/about-section";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { ContactSection } from "@/components/sections/contact-section";
import { CardGridSkeleton } from "@/components/ui/public-states";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await fetchPublicSettings();
  const title = `${settings.agencyName || SITE_CONFIG.agencyName} | ${
    settings.tagline || SITE_CONFIG.tagline
  }`;
  const description = settings.description || SITE_CONFIG.description;

  return {
    title: {
      absolute: title,
    },
    description,
    openGraph: {
      title,
      description,
    },
    alternates: {
      canonical: "/",
    },
  };
}

async function DynamicHeroSection() {
  const { settings } = await fetchPublicSettings();
  return (
    <HeroSection
      tagline={settings.tagline}
      heroTitle={settings.heroTitle}
      heroDescription={settings.heroDescription}
    />
  );
}

async function DynamicAboutSection() {
  const { settings } = await fetchPublicSettings();
  return (
    <AboutSection
      agencyName={settings.agencyName}
      tagline={settings.tagline}
      aboutDescription={settings.aboutDescription ?? settings.description}
      demoNotice={settings.demoNotice}
    />
  );
}

function SectionSkeleton({
  columns,
  count,
}: {
  columns: 2 | 3 | 4;
  count: number;
}) {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CardGridSkeleton columns={columns} count={count} />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Suspense fallback={<HeroSection />}>
        <DynamicHeroSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton columns={4} count={4} />}>
        <DestinationsSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton columns={2} count={4} />}>
        <PackagesSection />
      </Suspense>
      <WhyChooseUs />
      <Suspense fallback={<AboutSection />}>
        <DynamicAboutSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton columns={3} count={3} />}>
        <TestimonialsSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton columns={2} count={2} />}>
        <ContactSection />
      </Suspense>
    </>
  );
}
