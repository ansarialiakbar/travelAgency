import { z } from "zod";
import { optionalBooleanQuerySchema } from "../../utils/schemas";

export const listTestimonialsQuerySchema = z.object({
  featured: optionalBooleanQuerySchema,
});

export const createTestimonialBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(120),
  trip: z.string().trim().min(2).max(150),
  quote: z.string().trim().min(10).max(2000),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  imageUrl: z.string().trim().nullable().optional(),
  isFeatured: z.boolean().default(true),
  isActive: z.boolean().default(true),
  isPublished: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const updateTestimonialBodySchema = createTestimonialBodySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type ListTestimonialsQuery = z.infer<typeof listTestimonialsQuerySchema>;
export type CreateTestimonialBody = z.infer<typeof createTestimonialBodySchema>;
export type UpdateTestimonialBody = z.infer<typeof updateTestimonialBodySchema>;
