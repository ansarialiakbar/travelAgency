import Link from "next/link";
import {
  Compass,
  Globe,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { SITE_CONFIG } from "@/lib/config";
import type { SiteSettingsRecord } from "@/types/api";

interface FooterProps {
  settings?: SiteSettingsRecord;
}

export function Footer({ settings }: FooterProps) {
  const agencyName = settings?.agencyName ?? SITE_CONFIG.agencyName;
  const description = settings?.description ?? SITE_CONFIG.description;
  const phoneDisplay = settings?.phoneDisplay ?? SITE_CONFIG.demoContact.phoneDisplay;
  const email = settings?.email ?? SITE_CONFIG.demoContact.email;
  const address = settings?.address ?? SITE_CONFIG.demoContact.address;
  const logoUrl = settings?.logoUrl ?? null;
  const socialLinks = settings?.socialLinks ?? {};
  const instagramUrl = socialLinks.instagram;
  const facebookUrl = socialLinks.facebook;
  const youtubeUrl = socialLinks.youtube;
  const linkedinUrl = socialLinks.linkedin;

  return (
    <footer className="bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-5">
            <Link
              href="/#home"
              className="inline-flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
            >
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={`${agencyName} logo`}
                  className="h-9 w-9 rounded-lg bg-white object-contain p-0.5"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                  <Compass className="h-5 w-5 text-teal-soft" aria-hidden="true" />
                </span>
              )}
              <span className="text-lg font-bold tracking-tight">
                {agencyName}
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              {description}
            </p>

            {/* Social Media Icons */}
            <div className="mt-6 flex items-center gap-3">
              {instagramUrl ? (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  title="Instagram"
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
              ) : (
                <Link
                  href="/#contact"
                  aria-label="Instagram"
                  title="Instagram"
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
                </Link>
              )}

              {facebookUrl ? (
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  title="Facebook"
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
              ) : (
                <Link
                  href="/#contact"
                  aria-label="Facebook"
                  title="Facebook"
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
                </Link>
              )}

              {youtubeUrl && (
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  title="YouTube"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-xs font-bold text-slate-300 transition-colors hover:border-teal-soft hover:text-white"
                >
                  YT
                </a>
              )}

              {linkedinUrl && (
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  title="LinkedIn"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-xs font-bold text-slate-300 transition-colors hover:border-teal-soft hover:text-white"
                >
                  in
                </a>
              )}

              <Link
                href="/#home"
                aria-label="Website Top"
                title={agencyName}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-teal-soft hover:text-white"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
              </Link>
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
                  <Link
                    href={link.href}
                    className="text-slate-300 transition-colors hover:text-teal-soft"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Contact Info
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-soft" aria-hidden="true" />
                <span>{phoneDisplay}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-soft" aria-hidden="true" />
                <span>{email}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-soft" aria-hidden="true" />
                <span>{address}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/15 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p>
              &copy; 2026 {agencyName}. All rights reserved.
            </p>
            {settings?.demoNotice && (
              <p className="text-[11px] text-slate-400/90">
                {settings.demoNotice}
              </p>
            )}
          </div>
          <p>
            <Link href="/admin/login" className="hover:text-teal-soft">
              Admin Portal
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
