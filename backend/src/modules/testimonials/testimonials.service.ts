import { db } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import type {
  CreateTestimonialBody,
  UpdateTestimonialBody,
} from "./testimonials.schema";

export interface TestimonialRow {
  id: string;
  name: string;
  location: string;
  trip: string;
  quote: string;
  rating: number;
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: Date;
  updated_at: Date;
}

export interface TestimonialDto {
  id: string;
  name: string;
  location: string;
  trip: string;
  quote: string;
  rating: number;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export function mapTestimonialRow(row: TestimonialRow): TestimonialDto {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    trip: row.trip,
    quote: row.quote,
    rating: row.rating,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPublicTestimonials(filters?: {
  featured?: boolean;
}): Promise<TestimonialDto[]> {
  const query = db<TestimonialRow>("testimonials")
    .where({ is_active: true })
    .orderBy([
      { column: "display_order", order: "asc" },
      { column: "created_at", order: "desc" },
    ]);

  if (filters?.featured !== undefined) {
    query.andWhere({ is_featured: filters.featured });
  }

  const rows = await query;
  return rows.map(mapTestimonialRow);
}

export async function listAdminTestimonials(): Promise<TestimonialDto[]> {
  const rows = await db<TestimonialRow>("testimonials").orderBy([
    { column: "display_order", order: "asc" },
    { column: "created_at", order: "desc" },
  ]);
  return rows.map(mapTestimonialRow);
}

export async function createTestimonial(
  input: CreateTestimonialBody
): Promise<TestimonialDto> {
  const [created] = await db<TestimonialRow>("testimonials")
    .insert({
      name: input.name,
      location: input.location,
      trip: input.trip,
      quote: input.quote,
      rating: input.rating,
      is_featured: input.isFeatured,
      is_active: input.isActive,
      display_order: input.displayOrder,
    })
    .returning("*");

  return mapTestimonialRow(created);
}

export async function updateTestimonial(
  id: string,
  input: UpdateTestimonialBody
): Promise<TestimonialDto> {
  const existing = await db<TestimonialRow>("testimonials")
    .where({ id })
    .first();

  if (!existing) {
    throw new AppError("Testimonial not found", 404);
  }

  const updates: Partial<TestimonialRow> = {
    updated_at: new Date(),
  };

  if (input.name !== undefined) updates.name = input.name;
  if (input.location !== undefined) updates.location = input.location;
  if (input.trip !== undefined) updates.trip = input.trip;
  if (input.quote !== undefined) updates.quote = input.quote;
  if (input.rating !== undefined) updates.rating = input.rating;
  if (input.isFeatured !== undefined) updates.is_featured = input.isFeatured;
  if (input.isActive !== undefined) updates.is_active = input.isActive;
  if (input.displayOrder !== undefined)
    updates.display_order = input.displayOrder;

  const [updated] = await db<TestimonialRow>("testimonials")
    .where({ id })
    .update(updates)
    .returning("*");

  return mapTestimonialRow(updated);
}

export async function deleteTestimonial(id: string): Promise<void> {
  const deletedCount = await db<TestimonialRow>("testimonials")
    .where({ id })
    .del();

  if (deletedCount === 0) {
    throw new AppError("Testimonial not found", 404);
  }
}
