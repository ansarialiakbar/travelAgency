import { z } from "zod";
import {
  imageUrlSchema,
  optionalBooleanQuerySchema,
  slugFieldSchema,
} from "../../utils/schemas";

export const listDestinationsQuerySchema = z.object({
  featured: optionalBooleanQuerySchema,
});

export const createDestinationBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugFieldSchema.max(120).optional(),
  country: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(255),
  description: z.string().trim().min(10).max(5000),
  highlights: z.array(z.string().trim().min(1).max(200)).default([]),
  imageUrl: imageUrlSchema,
  imagePublicId: z.string().trim().max(255).nullable().optional(),
  imageAlt: z.string().trim().min(2).max(255),
  startingPrice: z.coerce.number().int().min(0),
  startingPriceLabel: z.string().trim().min(1).max(64).optional(),
  isFeatured: z.boolean().default(true),
  isActive: z.boolean().default(true),
  isPublished: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const updateDestinationBodySchema = createDestinationBodySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type ListDestinationsQuery = z.infer<typeof listDestinationsQuerySchema>;
export type CreateDestinationBody = z.infer<typeof createDestinationBodySchema>;
export type UpdateDestinationBody = z.infer<typeof updateDestinationBodySchema>;
