import { db } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import type { UpdateSiteSettingsBody } from "./settings.schema";

export interface SiteSettingsRow {
  id: string;
  key: string;
  agency_name: string;
  tagline: string;
  description: string;
  whatsapp_number: string;
  phone_display: string;
  email: string;
  address: string;
  business_hours: string;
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
  whatsappNumber: string;
  phoneDisplay: string;
  email: string;
  address: string;
  businessHours: string;
  demoNotice: string | null;
  updatedAt: Date;
}

export function mapSiteSettingsRow(row: SiteSettingsRow): SiteSettingsDto {
  return {
    id: row.id,
    key: row.key,
    agencyName: row.agency_name,
    tagline: row.tagline,
    description: row.description,
    whatsappNumber: row.whatsapp_number,
    phoneDisplay: row.phone_display,
    email: row.email,
    address: row.address,
    businessHours: row.business_hours,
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

  const updates: Partial<SiteSettingsRow> = {
    updated_at: new Date(),
  };

  if (input.agencyName !== undefined) updates.agency_name = input.agencyName;
  if (input.tagline !== undefined) updates.tagline = input.tagline;
  if (input.description !== undefined) updates.description = input.description;
  if (input.whatsappNumber !== undefined)
    updates.whatsapp_number = input.whatsappNumber;
  if (input.phoneDisplay !== undefined)
    updates.phone_display = input.phoneDisplay;
  if (input.email !== undefined) updates.email = input.email;
  if (input.address !== undefined) updates.address = input.address;
  if (input.businessHours !== undefined)
    updates.business_hours = input.businessHours;
  if (input.demoNotice !== undefined) updates.demo_notice = input.demoNotice;

  const [updated] = await db<SiteSettingsRow>("site_settings")
    .where({ key: "general" })
    .update(updates)
    .returning("*");

  return mapSiteSettingsRow(updated);
}
