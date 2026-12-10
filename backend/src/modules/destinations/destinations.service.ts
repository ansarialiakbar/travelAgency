import { db } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import { formatInrAmount, toSlug } from "../../utils/slug";
import { safeCleanupCloudinaryImage } from "../uploads/uploads.service";
import type {
  CreateDestinationBody,
  UpdateDestinationBody,
} from "./destinations.schema";

export interface DestinationRow {
  id: string;
  slug: string;
  name: string;
  country: string;
  tagline: string;
  description: string;
  highlights: string[] | unknown;
  image_url: string;
  image_public_id: string | null;
  image_alt: string;
  starting_price: number;
  starting_price_label: string;
  is_featured: boolean;
  is_active: boolean;
  is_published: boolean;
  display_order: number;
  created_at: Date;
  updated_at: Date;
}

export interface DestinationDto {
  id: string;
  slug: string;
  name: string;
  country: string;
  tagline: string;
  description: string;
  highlights: string[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  startingPrice: number;
  startingPriceLabel: string;
  isFeatured: boolean;
  isActive: boolean;
  isPublished: boolean;
  displayOrder: number;
  packageCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export function mapDestinationRow(
  row: DestinationRow,
  packageCount?: number
): DestinationDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    country: row.country,
    tagline: row.tagline,
    description: row.description,
    highlights: Array.isArray(row.highlights) ? row.highlights.map(String) : [],
    imageUrl: row.image_url,
    imagePublicId: row.image_public_id,
    imageAlt: row.image_alt,
    startingPrice: row.starting_price,
    startingPriceLabel: row.starting_price_label,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    isPublished: row.is_published,
    displayOrder: row.display_order,
    ...(packageCount !== undefined ? { packageCount } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPublicDestinations(filters?: {
  featured?: boolean;
}): Promise<DestinationDto[]> {
  const query = db<DestinationRow>("destinations")
    .where({ is_active: true, is_published: true })
    .orderBy([
      { column: "display_order", order: "asc" },
      { column: "created_at", order: "asc" },
    ]);

  if (filters?.featured !== undefined) {
    query.andWhere({ is_featured: filters.featured });
  }

  const [rows, publishedPackages] = await Promise.all([
    query,
    db("packages")
      .where({ is_active: true, is_published: true })
      .select("destination_id", "destination_name"),
  ]);

  return rows.map((row) => {
    const count = publishedPackages.filter(
      (pkg) =>
        pkg.destination_id === row.id ||
        (!pkg.destination_id &&
          String(pkg.destination_name).toLowerCase() === row.name.toLowerCase())
    ).length;
    return mapDestinationRow(row, count);
  });
}

export async function getPublicDestinationBySlug(slug: string): Promise<{
  destination: DestinationDto;
  packages: Array<{
    id: string;
    slug: string;
    name: string;
    title: string;
    destinationName: string;
    duration: string;
    durationDays: number;
    durationNights: number;
    startingPrice: number;
    pricePerPerson: number;
    currency: string;
    priceDisplay: string;
    description: string;
    highlights: string[];
    imageUrl: string;
    imageAlt: string;
  }>;
}> {
  const row = await db<DestinationRow>("destinations")
    .where({ slug, is_active: true, is_published: true })
    .first();

  if (!row) {
    throw new AppError("Destination not found", 404);
  }

  const packageRows = await db("packages")
    .where({ is_active: true, is_published: true })
    .andWhere((qb) => {
      qb.where("destination_id", row.id).orWhereRaw(
        "LOWER(destination_name) = LOWER(?)",
        [row.name]
      );
    })
    .orderBy([
      { column: "display_order", order: "asc" },
      { column: "created_at", order: "asc" },
    ]);

  return {
    destination: mapDestinationRow(row, packageRows.length),
    packages: packageRows.map((pkg) => ({
      id: pkg.id,
      slug: pkg.slug,
      name: pkg.name,
      title: pkg.title ?? pkg.name,
      destinationName: pkg.destination_name,
      duration: pkg.duration,
      durationDays: pkg.duration_days ?? 1,
      durationNights: pkg.duration_nights ?? 0,
      startingPrice: pkg.starting_price,
      pricePerPerson: Number(pkg.price_per_person ?? pkg.starting_price),
      currency: pkg.currency ?? "INR",
      priceDisplay: pkg.price_display,
      description: pkg.description,
      highlights: Array.isArray(pkg.highlights) ? pkg.highlights : [],
      imageUrl: pkg.image_url,
      imageAlt: pkg.image_alt,
    })),
  };
}

export async function listAdminDestinations(): Promise<DestinationDto[]> {
  const rows = await db<DestinationRow>("destinations").orderBy([
    { column: "display_order", order: "asc" },
    { column: "created_at", order: "desc" },
  ]);
  return rows.map((row) => mapDestinationRow(row));
}

export async function getAdminDestinationById(
  id: string
): Promise<DestinationDto> {
  const row = await db<DestinationRow>("destinations").where({ id }).first();
  if (!row) {
    throw new AppError("Destination not found", 404);
  }
  return mapDestinationRow(row);
}

export async function createDestination(
  input: CreateDestinationBody
): Promise<DestinationDto> {
  const slug = input.slug ? input.slug : toSlug(input.name);
  if (!slug) {
    throw new AppError("Could not derive a valid slug from destination name", 400);
  }

  const startingPriceLabel =
    input.startingPriceLabel ?? `From ${formatInrAmount(input.startingPrice)}`;
  const isPublished = input.isPublished ?? input.isActive;

  const [created] = await db<DestinationRow>("destinations")
    .insert({
      slug,
      name: input.name,
      country: input.country,
      tagline: input.tagline,
      description: input.description,
      highlights: JSON.stringify(input.highlights),
      image_url: input.imageUrl,
      image_public_id: input.imagePublicId ?? null,
      image_alt: input.imageAlt,
      starting_price: input.startingPrice,
      starting_price_label: startingPriceLabel,
      is_featured: input.isFeatured,
      is_active: input.isActive,
      is_published: isPublished,
      display_order: input.displayOrder,
    })
    .returning("*");

  return mapDestinationRow(created);
}

export async function updateDestination(
  id: string,
  input: UpdateDestinationBody
): Promise<DestinationDto> {
  const existing = await db<DestinationRow>("destinations")
    .where({ id })
    .first();

  if (!existing) {
    throw new AppError("Destination not found", 404);
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date(),
  };

  if (input.name !== undefined) updates.name = input.name;
  if (input.slug !== undefined) updates.slug = input.slug;
  if (input.country !== undefined) updates.country = input.country;
  if (input.tagline !== undefined) updates.tagline = input.tagline;
  if (input.description !== undefined) updates.description = input.description;
  if (input.highlights !== undefined)
    updates.highlights = JSON.stringify(input.highlights);
  if (input.imageUrl !== undefined) {
    updates.image_url = input.imageUrl;
    if (
      input.imageUrl !== existing.image_url &&
      input.imagePublicId === undefined
    ) {
      updates.image_public_id = null;
    }
  }
  if (input.imagePublicId !== undefined)
    updates.image_public_id = input.imagePublicId;
  if (input.imageAlt !== undefined) updates.image_alt = input.imageAlt;
  if (input.startingPrice !== undefined)
    updates.starting_price = input.startingPrice;
  if (input.startingPriceLabel !== undefined) {
    updates.starting_price_label = input.startingPriceLabel;
  } else if (input.startingPrice !== undefined) {
    updates.starting_price_label = `From ${formatInrAmount(input.startingPrice)}`;
  }
  if (input.isFeatured !== undefined) updates.is_featured = input.isFeatured;
  if (input.isActive !== undefined) {
    updates.is_active = input.isActive;
    if (input.isPublished === undefined) {
      updates.is_published = input.isActive;
    }
  }
  if (input.isPublished !== undefined) updates.is_published = input.isPublished;
  if (input.displayOrder !== undefined)
    updates.display_order = input.displayOrder;

  const [updated] = await db<DestinationRow>("destinations")
    .where({ id })
    .update(updates)
    .returning("*");

  if (
    existing.image_public_id &&
    existing.image_public_id !== updated.image_public_id
  ) {
    await safeCleanupCloudinaryImage(existing.image_public_id);
  }

  return mapDestinationRow(updated);
}

export async function deleteDestination(id: string): Promise<void> {
  const [deleted] = await db<DestinationRow>("destinations")
    .where({ id })
    .del()
    .returning(["id", "image_public_id"]);

  if (!deleted) {
    throw new AppError("Destination not found", 404);
  }

  if (deleted.image_public_id) {
    await safeCleanupCloudinaryImage(deleted.image_public_id);
  }
}
