import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { fetchPublicDestinations, fetchPublicSettings } from "@/lib/public-api";
import { buildGeneralQuoteMessage } from "@/lib/whatsapp";
import { EnquiryForm } from "@/components/ui/enquiry-form";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";

export async function ContactSection() {
  const [settingsRes, destinationsRes] = await Promise.all([
    fetchPublicSettings(),
    fetchPublicDestinations(),
  ]);

  const settings = settingsRes.settings;

  return (
    <section
      id="contact"
      className="border-t border-border-subtle bg-surface py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Column: Agency Contact Details */}
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-dark">
              Contact &amp; Enquiry
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Start Planning Your Next Holiday
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              Share your destination ideas, travel dates, and group size. Use the
              enquiry form or message directly on WhatsApp to start a
              conversation.
            </p>

            <div className="mt-6">
              <WhatsAppButton
                message={buildGeneralQuoteMessage(settings.agencyName)}
                phoneNumber={settings.whatsappNumber}
                label="Chat Directly on WhatsApp"
              />
            </div>

            <div className="mt-8 rounded-2xl border border-border-subtle bg-canvas p-6">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <h3 className="text-sm font-bold text-navy">
                  Agency Contact Details
                </h3>
              </div>

              <dl className="mt-4 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-dark" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-medium text-ink-muted">Phone / WhatsApp</dt>
                    <dd className="font-medium text-navy">{settings.phoneDisplay}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-dark" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-medium text-ink-muted">Email</dt>
                    <dd className="font-medium text-navy">{settings.email}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-dark" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-medium text-ink-muted">Office</dt>
                    <dd className="font-medium text-navy">{settings.address}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-dark" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-medium text-ink-muted">Business Hours</dt>
                    <dd className="font-medium text-navy">{settings.businessHours}</dd>
                  </div>
                </div>
              </dl>
            </div>
          </div>

          {/* Right Column: Validated Enquiry Form + WhatsApp */}
          <div className="lg:col-span-7">
            <EnquiryForm
              destinations={destinationsRes.destinations}
              whatsappNumber={settings.whatsappNumber}
              agencyName={settings.agencyName}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
