import { z } from "zod";

export const UPLOAD_FOLDERS = [
  "destinations",
  "packages",
  "itineraries",
  "testimonials",
  "branding",
  "general",
] as const;

export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export const uploadImageBodySchema = z.object({
  folder: z.enum(UPLOAD_FOLDERS).default("general"),
});

export const deleteImageBodySchema = z.object({
  publicId: z.string().trim().min(1, "publicId is required").max(255),
});

export type UploadImageBody = z.infer<typeof uploadImageBodySchema>;
export type DeleteImageBody = z.infer<typeof deleteImageBodySchema>;
