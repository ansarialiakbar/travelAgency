import { z } from "zod";

export const uploadImageBodySchema = z.object({
  folder: z
    .enum(["destinations", "packages", "general"])
    .default("general"),
});

export const deleteImageBodySchema = z.object({
  publicId: z.string().trim().min(1, "publicId is required").max(255),
});

export type UploadImageBody = z.infer<typeof uploadImageBodySchema>;
export type DeleteImageBody = z.infer<typeof deleteImageBodySchema>;
