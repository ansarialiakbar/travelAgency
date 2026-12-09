import {
  Compass,
  Globe,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { SITE_CONFIG } from "@/lib/config";

export function Footer() {
  return (
    <footer className="bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-5">
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                <Compass className="h-5 w-5 text-teal-soft" aria-hidden="true" />
              </span>
              <span className="text-lg font-bold tracking-tight">
                {SITE_CONFIG.agencyName}
              </span>
            </a>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              {SITE_CONFIG.description}
            </p>

            {/* Social Media Icons (Demo Portfolio Links) */}
            <div className="mt-6 flex items-center gap-3">
              <a
                href="#contact"
                aria-label="Instagram (Demo Showcase Link)"
                title="Instagram (Demo)"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-teal-soft hover:text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href="#contact"
                aria-label="Facebook (Demo Showcase Link)"
                title="Facebook (Demo)"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-teal-soft hover:text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              <a
                href="#home"
                aria-label="Website Top (Demo Showcase Link)"
                title="ExploreWorld Travels"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-teal-soft hover:text-white"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SITE_CONFIG.navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-slate-300 transition-colors hover:text-teal-soft"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Fictional Demo Contact Info */}
          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Contact Info (Fictional Demo)
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-soft" aria-hidden="true" />
                <span>{SITE_CONFIG.demoContact.phoneDisplay}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-soft" aria-hidden="true" />
                <span>{SITE_CONFIG.demoContact.email}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-soft" aria-hidden="true" />
                <span>{SITE_CONFIG.demoContact.address}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Demo Disclaimer */}
        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/15 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            &copy; 2026 {SITE_CONFIG.agencyName}. Fictional demo project for
            portfolio showcase.
          </p>
          <p>All contact details, packages, and reviews are illustrative.</p>
        </div>
      </div>
    </footer>
  );
}
