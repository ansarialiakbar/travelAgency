import { Info, Quote, Star } from "lucide-react";
import { fetchPublicSettings, fetchPublicTestimonials } from "@/lib/public-api";
import {
  PublicEmptyState,
  PublicErrorState,
} from "@/components/ui/public-states";

export async function TestimonialsSection() {
  const [{ ok, testimonials, error }, { settings }] = await Promise.all([
    fetchPublicTestimonials({ featured: true }),
    fetchPublicSettings(),
  ]);
  const isDemoMode = Boolean(settings.demoNotice?.trim());

  return (
    <section className="bg-canvas py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
              Traveller Stories
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Traveller Testimonials
            </h2>
            <p className="mt-3 text-base text-ink-muted">
              Feedback and holiday experiences shared by travellers who planned
              their trips with us.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-medium text-ink-muted md:self-auto">
            <Info className="h-3.5 w-3.5 text-teal-dark" aria-hidden="true" />
            {isDemoMode
              ? "Fictional Sample Testimonials (Demo)"
              : "Customer Testimonials"}
          </span>
        </div>

        <div className="mt-10">
          {!ok ? (
            <PublicErrorState
              title="Could not load testimonials"
              message={error ?? "Please try again shortly."}
            />
          ) : testimonials.length === 0 ? (
            <PublicEmptyState
              title="No traveller stories published yet"
              description="Check back soon for holiday stories from our travellers."
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-6 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Quote className="h-6 w-6 text-teal/60" aria-hidden="true" />
                      <div
                        className="flex items-center gap-0.5 text-amber-500"
                        aria-label={`${item.rating} out of 5 stars`}
                      >
                        {Array.from({ length: item.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="h-4 w-4 fill-current"
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-ink">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-3 border-t border-border-subtle pt-4">
                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-10 w-10 shrink-0 rounded-full border border-border-subtle object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-navy">{item.name}</p>
                      <p className="text-xs text-ink-muted">
                        {item.location} &bull; {item.trip}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
