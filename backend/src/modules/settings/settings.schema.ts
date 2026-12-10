import { z } from "zod";

export const updateSiteSettingsBodySchema = z
  .object({
    agencyName: z.string().trim().min(2).max(150).optional(),
    tagline: z.string().trim().min(2).max(255).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    logoUrl: z.string().trim().nullable().optional(),
    whatsappNumber: z
      .string()
      .trim()
      .transform((val) => val.replace(/\D/g, ""))
      .refine(
        (digits) => digits.length >= 10 && digits.length <= 15,
        "WhatsApp number must contain 10 to 15 digits (country code + number)"
      )
      .optional(),
    phoneDisplay: z.string().trim().min(5).max(64).optional(),
    email: z.string().trim().email().max(255).optional(),
    address: z.string().trim().min(5).max(500).optional(),
    businessHours: z.string().trim().min(3).max(150).optional(),
    aboutDescription: z
      .string()
      .trim()
      .max(5000)
      .nullable()
      .optional()
      .transform((val) => (val === undefined ? undefined : val || null)),
    heroTitle: z
      .string()
      .trim()
      .max(255)
      .nullable()
      .optional()
      .transform((val) => (val === undefined ? undefined : val || null)),
    heroDescription: z
      .string()
      .trim()
      .max(2000)
      .nullable()
      .optional()
      .transform((val) => (val === undefined ? undefined : val || null)),
    socialLinks: z
      .record(z.string().trim().min(1).max(40), z.string().trim().max(500))
      .transform((links) => {
        const cleaned: Record<string, string> = {};
        for (const [key, value] of Object.entries(links)) {
          if (value.length > 0) {
            cleaned[key] = value;
          }
        }
        return cleaned;
      })
      .refine(
        (links) =>
          Object.values(links).every(
            (url) => url.startsWith("https://") || url.startsWith("http://")
          ),
        "Social links must be valid http:// or https:// URLs"
      )
      .optional(),
    demoNotice: z.string().trim().max(1000).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one setting field must be provided for update",
  });

export type UpdateSiteSettingsBody = z.infer<
  typeof updateSiteSettingsBodySchema
>;
