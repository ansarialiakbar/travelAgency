import { db } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import type { UpdateSiteSettingsBody } from "./settings.schema";

export interface SiteSettingsRow {
  id: string;
  key: string;
  agency_name: string;
  tagline: string;
  description: string;
  logo_url: string | null;
  whatsapp_number: string;
  phone_display: string;
  email: string;
  address: string;
  business_hours: string;
  about_description: string | null;
  hero_title: string | null;
  hero_description: string | null;
  social_links: Record<string, string> | unknown;
  demo_notice: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface SiteSettingsDto {
  id: string;
  key: string;
  agencyName: string;
  tagline: string;
  description: string;
  logoUrl: string | null;
  whatsappNumber: string;
  phoneDisplay: string;
  email: string;
  address: string;
  businessHours: string;
  aboutDescription: string | null;
  heroTitle: string | null;
  heroDescription: string | null;
  socialLinks: Record<string, string>;
  demoNotice: string | null;
  updatedAt: Date;
}

export function mapSiteSettingsRow(row: SiteSettingsRow): SiteSettingsDto {
  const socialLinks =
    typeof row.social_links === "object" &&
    row.social_links !== null &&
    !Array.isArray(row.social_links)
      ? (row.social_links as Record<string, string>)
      : {};

  return {
    id: row.id,
    key: row.key,
    agencyName: row.agency_name,
    tagline: row.tagline,
    description: row.description,
    logoUrl: row.logo_url ?? null,
    whatsappNumber: row.whatsapp_number,
    phoneDisplay: row.phone_display,
    email: row.email,
    address: row.address,
    businessHours: row.business_hours,
    aboutDescription: row.about_description ?? null,
    heroTitle: row.hero_title ?? null,
    heroDescription: row.hero_description ?? null,
    socialLinks,
    demoNotice: row.demo_notice,
    updatedAt: row.updated_at,
  };
}

export async function getSiteSettings(): Promise<SiteSettingsDto> {
  const row = await db<SiteSettingsRow>("site_settings")
    .where({ key: "general" })
    .first();

  if (!row) {
    throw new AppError("Site settings not initialized", 404);
  }

  return mapSiteSettingsRow(row);
}

export async function updateSiteSettings(
  input: UpdateSiteSettingsBody
): Promise<SiteSettingsDto> {
  const existing = await db<SiteSettingsRow>("site_settings")
    .where({ key: "general" })
    .first();

  if (!existing) {
    throw new AppError("Site settings not initialized", 404);
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date(),
  };

  if (input.agencyName !== undefined) updates.agency_name = input.agencyName;
  if (input.tagline !== undefined) updates.tagline = input.tagline;
  if (input.description !== undefined) updates.description = input.description;
  if (input.logoUrl !== undefined) updates.logo_url = input.logoUrl;
  if (input.whatsappNumber !== undefined)
    updates.whatsapp_number = input.whatsappNumber;
  if (input.phoneDisplay !== undefined)
    updates.phone_display = input.phoneDisplay;
  if (input.email !== undefined) updates.email = input.email;
  if (input.address !== undefined) updates.address = input.address;
  if (input.businessHours !== undefined)
    updates.business_hours = input.businessHours;
  if (input.aboutDescription !== undefined)
    updates.about_description = input.aboutDescription;
  if (input.heroTitle !== undefined) updates.hero_title = input.heroTitle;
  if (input.heroDescription !== undefined)
    updates.hero_description = input.heroDescription;
  if (input.socialLinks !== undefined)
    updates.social_links = JSON.stringify(input.socialLinks);
  if (input.demoNotice !== undefined) updates.demo_notice = input.demoNotice;

  const [updated] = await db<SiteSettingsRow>("site_settings")
    .where({ key: "general" })
    .update(updates)
    .returning("*");

  return mapSiteSettingsRow(updated);
}
