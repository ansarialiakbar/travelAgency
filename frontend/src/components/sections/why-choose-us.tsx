import type { LucideIcon } from "lucide-react";
import {
  BadgeIndianRupee,
  Compass,
  Headphones,
  Sparkles,
} from "lucide-react";
import { BENEFITS } from "@/data/agency";
import type { BenefitIconName } from "@/types";

const BENEFIT_ICONS: Record<BenefitIconName, LucideIcon> = {
  compass: Compass,
  sparkles: Sparkles,
  "badge-indian-rupee": BadgeIndianRupee,
  headphones: Headphones,
};

export function WhyChooseUs() {
  return (
    <section className="bg-canvas py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
            Why Choose Us
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Travel Planning Made Clear and Personal
          </h2>
          <p className="mt-3 text-base text-ink-muted">
            Designed to give travellers confidence from the first enquiry to the
            final flight home.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((benefit) => {
            const Icon = BENEFIT_ICONS[benefit.iconName];

            return (
              <div
                key={benefit.id}
                className="rounded-xl border border-border-subtle bg-surface p-6 shadow-xs transition-shadow duration-200 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-soft text-teal-dark">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-navy">
                  {benefit.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {benefit.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
