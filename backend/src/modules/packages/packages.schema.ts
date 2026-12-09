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
});

export const listPublicPackagesQuerySchema = z.object({
  destination: z.string().trim().min(1).max(120).optional(),
  featured: optionalBooleanQuerySchema,
  search: z.string().trim().min(1).max(120).optional(),
});

export const listAdminPackagesQuerySchema = z.object({
  destinationId: z.string().uuid().optional(),
});

export const createPackageBodySchema = z.object({
  destinationId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(150),
  slug: slugFieldSchema.optional(),
  destinationName: z.string().trim().min(2).max(120),
  duration: z.string().trim().min(2).max(100),
  startingPrice: z.coerce.number().int().min(0),
  priceDisplay: z.string().trim().min(1).max(64).optional(),
  description: z.string().trim().min(10).max(5000),
  highlights: z.array(z.string().trim().min(1).max(200)).default([]),
  itinerary: z.array(itineraryItemSchema).default([]),
  inclusions: z.array(z.string().trim().min(1).max(200)).default([]),
  exclusions: z.array(z.string().trim().min(1).max(200)).default([]),
  imageUrl: imageUrlSchema,
  imagePublicId: z.string().trim().max(255).nullable().optional(),
  imageAlt: z.string().trim().min(2).max(255),
  isFeatured: z.boolean().default(true),
  isActive: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const updatePackageBodySchema = createPackageBodySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type ItineraryItem = z.infer<typeof itineraryItemSchema>;
export type ListPublicPackagesQuery = z.infer<typeof listPublicPackagesQuerySchema>;
export type ListAdminPackagesQuery = z.infer<typeof listAdminPackagesQuerySchema>;
export type CreatePackageBody = z.infer<typeof createPackageBodySchema>;
export type UpdatePackageBody = z.infer<typeof updatePackageBodySchema>;
