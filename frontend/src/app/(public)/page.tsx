import { HeroSection } from "@/components/sections/hero-section";
import { DestinationsSection } from "@/components/sections/destinations-section";
import { PackagesSection } from "@/components/sections/packages-section";
import { WhyChooseUs } from "@/components/sections/why-choose-us";
import { AboutSection } from "@/components/sections/about-section";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { ContactSection } from "@/components/sections/contact-section";

export default function Home() {
  return (
    <>
      <HeroSection />
      <DestinationsSection />
      <PackagesSection />
      <WhyChooseUs />
      <AboutSection />
      <TestimonialsSection />
      <ContactSection />
    </>
  );
}
