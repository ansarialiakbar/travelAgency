import { z } from "zod";

export const uuidParamSchema = z.object({
  id: z.string().uuid("Invalid UUID identifier"),
});

export const slugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(150)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format"),
});

export const optionalBooleanQuerySchema = z
  .enum(["true", "false"])
  .transform((val) => val === "true")
  .optional();

export const slugFieldSchema = z
  .string()
  .trim()
  .min(2)
  .max(150)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain lowercase letters, numbers, and hyphens only"
  );

export const imageUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required")
  .refine(
    (val) =>
      val.startsWith("/images/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Image URL must be a valid /images/... path or http(s) URL"
  );
