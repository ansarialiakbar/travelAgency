import { Suspense } from "react";
import type { Metadata } from "next";
import { ContactSection } from "@/components/sections/contact-section";
import { CardGridSkeleton } from "@/components/ui/public-states";

export const metadata: Metadata = {
  title: "Contact & Trip Enquiry",
  description:
    "Plan your customized holiday with ExploreWorld Travels. Submit an enquiry online or message our travel team directly on WhatsApp.",
  openGraph: {
    title: "Contact ExploreWorld Travels",
    description:
      "Get customized holiday quotes, itinerary advice, and instant WhatsApp travel assistance.",
  },
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <CardGridSkeleton columns={2} count={2} />
        </div>
      }
    >
      <ContactSection />
    </Suspense>
  );
}
