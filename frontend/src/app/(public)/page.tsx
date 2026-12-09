import { Suspense } from "react";
import { HeroSection } from "@/components/sections/hero-section";
import { DestinationsSection } from "@/components/sections/destinations-section";
import { PackagesSection } from "@/components/sections/packages-section";
import { WhyChooseUs } from "@/components/sections/why-choose-us";
import { AboutSection } from "@/components/sections/about-section";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { ContactSection } from "@/components/sections/contact-section";

function SectionPlaceholder({ label }: { label: string }) {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm text-ink-muted">Loading {label}...</p>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <HeroSection />
      <Suspense fallback={<SectionPlaceholder label="destinations" />}>
        <DestinationsSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder label="tour packages" />}>
        <PackagesSection />
      </Suspense>
      <WhyChooseUs />
      <AboutSection />
      <Suspense fallback={<SectionPlaceholder label="testimonials" />}>
        <TestimonialsSection />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder label="contact form" />}>
        <ContactSection />
      </Suspense>
    </>
  );
}
