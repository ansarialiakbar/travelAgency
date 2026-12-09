import { z } from "zod";
import {
  imageUrlSchema,
  optionalBooleanQuerySchema,
  slugFieldSchema,
} from "../../utils/schemas";

export const itineraryItemSchema = z.object({
  day: z.coerce.number().int().min(1).max(60),
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().min(2).max(2000),
  imageUrl: z.string().trim().nullable().optional(),
});

export const listPublicPackagesQuerySchema = z
  .object({
    destination: z.string().trim().min(1).max(120).optional(),
    featured: optionalBooleanQuerySchema,
    search: z.string().trim().min(1).max(120).optional(),
    minPrice: z.coerce
      .number()
      .min(0, "minPrice must be 0 or greater")
      .optional(),
    maxPrice: z.coerce
      .number()
      .min(0, "maxPrice must be 0 or greater")
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(50, "limit cannot exceed 50")
      .default(20),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: "minPrice cannot be greater than maxPrice",
      path: ["minPrice"],
    }
  );

export const listAdminPackagesQuerySchema = z.object({
  destinationId: z.string().uuid().optional(),
});

export const createPackageBodySchema = z.object({
  destinationId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(150),
  title: z.string().trim().min(2).max(150).optional(),
  slug: slugFieldSchema.optional(),
  destinationName: z.string().trim().min(2).max(120),
  duration: z.string().trim().min(2).max(100),
  durationDays: z.coerce.number().int().min(1).max(60).optional(),
  durationNights: z.coerce.number().int().min(0).max(60).optional(),
  startingPrice: z.coerce.number().int().min(0),
  pricePerPerson: z.coerce.number().min(0).optional(),
  currency: z.string().trim().min(2).max(10).default("INR"),
  priceDisplay: z.string().trim().min(1).max(64).optional(),
  description: z.string().trim().min(10).max(5000),
  shortDescription: z.string().trim().max(1000).optional(),
  fullDescription: z.string().trim().max(10000).optional(),
  highlights: z.array(z.string().trim().min(1).max(200)).default([]),
  itinerary: z.array(itineraryItemSchema).default([]),
  gallery: z.array(z.string().trim().min(1)).default([]),
  inclusions: z.array(z.string().trim().min(1).max(200)).default([]),
  exclusions: z.array(z.string().trim().min(1).max(200)).default([]),
  imageUrl: imageUrlSchema,
  imagePublicId: z.string().trim().max(255).nullable().optional(),
  imageAlt: z.string().trim().min(2).max(255),
  isFeatured: z.boolean().default(true),
  isActive: z.boolean().default(true),
  isPublished: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const updatePackageBodySchema = createPackageBodySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type ItineraryItem = z.infer<typeof itineraryItemSchema>;
export type ListPublicPackagesQuery = z.infer<
  typeof listPublicPackagesQuerySchema
>;
export type ListAdminPackagesQuery = z.infer<
  typeof listAdminPackagesQuerySchema
>;
export type CreatePackageBody = z.infer<typeof createPackageBodySchema>;
export type UpdatePackageBody = z.infer<typeof updatePackageBodySchema>;
