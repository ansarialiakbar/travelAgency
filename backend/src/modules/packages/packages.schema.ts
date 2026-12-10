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
  search: z.string().trim().min(1).max(120).optional(),
  status: z.enum(["all", "published", "unpublished"]).default("all"),
  sortBy: z
    .enum(["displayOrder", "createdAt", "price", "title"])
    .default("displayOrder"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const packageFieldsObject = z.object({
  destinationId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(150).optional(),
  title: z.string().trim().min(2).max(150).optional(),
  slug: slugFieldSchema.optional(),
  destinationName: z.string().trim().min(2).max(120),
  duration: z.string().trim().min(2).max(100).optional(),
  durationDays: z.coerce
    .number()
    .int("Duration days must be a whole number")
    .min(1, "Duration days must be at least 1")
    .max(60, "Duration days cannot exceed 60")
    .optional(),
  durationNights: z.coerce
    .number()
    .int("Duration nights must be a whole number")
    .min(0, "Duration nights cannot be negative")
    .max(60, "Duration nights cannot exceed 60")
    .optional(),
  startingPrice: z.coerce
    .number()
    .positive("Price must be greater than 0")
    .optional(),
  pricePerPerson: z.coerce
    .number()
    .positive("Price per person must be greater than 0")
    .optional(),
  currency: z.string().trim().min(3).max(10).default("INR"),
  priceDisplay: z.string().trim().min(1).max(64).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  shortDescription: z.string().trim().min(10).max(1000).optional(),
  fullDescription: z.string().trim().min(10).max(10000).optional(),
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

export const createPackageBodySchema = packageFieldsObject
  .refine((data) => Boolean(data.title || data.name), {
    message: "Package title is required",
    path: ["title"],
  })
  .refine(
    (data) =>
      data.pricePerPerson !== undefined || data.startingPrice !== undefined,
    {
      message: "Price per person is required and must be greater than 0",
      path: ["pricePerPerson"],
    }
  )
  .refine(
    (data) =>
      Boolean(data.shortDescription || data.fullDescription || data.description),
    {
      message: "Package description is required (at least 10 characters)",
      path: ["shortDescription"],
    }
  )
  .refine(
    (data) =>
      data.durationDays === undefined ||
      data.durationNights === undefined ||
      data.durationNights <= data.durationDays + 1,
    {
      message: "Duration nights cannot exceed duration days + 1",
      path: ["durationNights"],
    }
  );

export const updatePackageBodySchema = packageFieldsObject
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  })
  .refine(
    (data) =>
      data.durationDays === undefined ||
      data.durationNights === undefined ||
      data.durationNights <= data.durationDays + 1,
    {
      message: "Duration nights cannot exceed duration days + 1",
      path: ["durationNights"],
    }
  );

export const updatePackageStatusBodySchema = z
  .object({
    isPublished: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine(
    (data) => data.isPublished !== undefined || data.isFeatured !== undefined,
    {
      message: "Provide isPublished or isFeatured to update status",
    }
  );

export const packageDayParamSchema = z.object({
  id: z.string().uuid("Invalid package ID"),
  dayId: z.string().uuid("Invalid itinerary day ID"),
});

export const createItineraryDayBodySchema = z.object({
  dayNumber: z.coerce
    .number()
    .int("Day number must be a whole number")
    .min(1, "Day number must be at least 1")
    .max(60, "Day number cannot exceed 60")
    .optional(),
  title: z.string().trim().min(2, "Day title is required").max(200),
  description: z
    .string()
    .trim()
    .min(2, "Day description is required")
    .max(4000),
  imageUrl: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const updateItineraryDayBodySchema = z
  .object({
    dayNumber: z.coerce.number().int().min(1).max(60).optional(),
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().min(2).max(4000).optional(),
    imageUrl: z
      .string()
      .trim()
      .nullable()
      .optional()
      .transform((val) => {
        if (val === undefined) return undefined;
        return val && val.length > 0 ? val : null;
      }),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one itinerary field to update",
  });

export const reorderItineraryBodySchema = z.object({
  orderedDayIds: z
    .array(z.string().uuid("Invalid itinerary day ID"))
    .min(1, "Provide at least one itinerary day ID to reorder")
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Duplicate itinerary day IDs are not allowed"
    ),
});

export type CreateItineraryDayBody = z.infer<
  typeof createItineraryDayBodySchema
>;
export type UpdateItineraryDayBody = z.infer<
  typeof updateItineraryDayBodySchema
>;
export type ReorderItineraryBody = z.infer<typeof reorderItineraryBodySchema>;

export type ItineraryItem = z.infer<typeof itineraryItemSchema>;
export type ListPublicPackagesQuery = z.infer<
  typeof listPublicPackagesQuerySchema
>;
export type ListAdminPackagesQuery = z.infer<
  typeof listAdminPackagesQuerySchema
>;
export type CreatePackageBody = z.infer<typeof createPackageBodySchema>;
export type UpdatePackageBody = z.infer<typeof updatePackageBodySchema>;
export type UpdatePackageStatusBody = z.infer<
  typeof updatePackageStatusBodySchema
>;
