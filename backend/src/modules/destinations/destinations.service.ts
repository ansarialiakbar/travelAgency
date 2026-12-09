import { db } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import { formatInrAmount, toSlug } from "../../utils/slug";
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
  image_url: string;
  image_public_id: string | null;
  image_alt: string;
  starting_price: number;
  starting_price_label: string;
  is_featured: boolean;
  is_active: boolean;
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
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  startingPrice: number;
  startingPriceLabel: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export function mapDestinationRow(row: DestinationRow): DestinationDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    country: row.country,
    tagline: row.tagline,
    description: row.description,
    imageUrl: row.image_url,
    imagePublicId: row.image_public_id,
    imageAlt: row.image_alt,
    startingPrice: row.starting_price,
    startingPriceLabel: row.starting_price_label,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPublicDestinations(filters?: {
  featured?: boolean;
}): Promise<DestinationDto[]> {
  const query = db<DestinationRow>("destinations")
    .where({ is_active: true })
    .orderBy([
      { column: "display_order", order: "asc" },
      { column: "created_at", order: "asc" },
    ]);

  if (filters?.featured !== undefined) {
    query.andWhere({ is_featured: filters.featured });
  }

  const rows = await query;
  return rows.map(mapDestinationRow);
}

export async function getPublicDestinationBySlug(slug: string): Promise<{
  destination: DestinationDto;
  packages: Array<{
    id: string;
    slug: string;
    name: string;
    destinationName: string;
    duration: string;
    startingPrice: number;
    priceDisplay: string;
    description: string;
    highlights: string[];
    imageUrl: string;
    imageAlt: string;
  }>;
}> {
  const row = await db<DestinationRow>("destinations")
    .where({ slug, is_active: true })
    .first();

  if (!row) {
    throw new AppError("Destination not found", 404);
  }

  const packageRows = await db("packages")
    .where({ is_active: true })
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
    destination: mapDestinationRow(row),
    packages: packageRows.map((pkg) => ({
      id: pkg.id,
      slug: pkg.slug,
      name: pkg.name,
      destinationName: pkg.destination_name,
      duration: pkg.duration,
      startingPrice: pkg.starting_price,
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
  return rows.map(mapDestinationRow);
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

  const [created] = await db<DestinationRow>("destinations")
    .insert({
      slug,
      name: input.name,
      country: input.country,
      tagline: input.tagline,
      description: input.description,
      image_url: input.imageUrl,
      image_public_id: input.imagePublicId ?? null,
      image_alt: input.imageAlt,
      starting_price: input.startingPrice,
      starting_price_label: startingPriceLabel,
      is_featured: input.isFeatured,
      is_active: input.isActive,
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

  const updates: Partial<DestinationRow> = {
    updated_at: new Date(),
  };

  if (input.name !== undefined) updates.name = input.name;
  if (input.slug !== undefined) updates.slug = input.slug;
  if (input.country !== undefined) updates.country = input.country;
  if (input.tagline !== undefined) updates.tagline = input.tagline;
  if (input.description !== undefined) updates.description = input.description;
  if (input.imageUrl !== undefined) updates.image_url = input.imageUrl;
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
  if (input.isActive !== undefined) updates.is_active = input.isActive;
  if (input.displayOrder !== undefined)
    updates.display_order = input.displayOrder;

  const [updated] = await db<DestinationRow>("destinations")
    .where({ id })
    .update(updates)
    .returning("*");

  return mapDestinationRow(updated);
}

export async function deleteDestination(id: string): Promise<void> {
  const deletedCount = await db<DestinationRow>("destinations")
    .where({ id })
    .del();

  if (deletedCount === 0) {
    throw new AppError("Destination not found", 404);
  }
}
