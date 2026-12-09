import { db } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import { formatInrAmount, toSlug } from "../../utils/slug";
import type {
  CreatePackageBody,
  ItineraryItem,
  ListAdminPackagesQuery,
  ListPublicPackagesQuery,
  UpdatePackageBody,
} from "./packages.schema";

export interface PackageRow {
  id: string;
  destination_id: string | null;
  slug: string;
  name: string;
  destination_name: string;
  duration: string;
  starting_price: number;
  price_display: string;
  description: string;
  highlights: string[] | unknown;
  itinerary: ItineraryItem[] | unknown;
  inclusions: string[] | unknown;
  exclusions: string[] | unknown;
  image_url: string;
  image_public_id: string | null;
  image_alt: string;
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: Date;
  updated_at: Date;
}

export interface PackageDto {
  id: string;
  destinationId: string | null;
  slug: string;
  name: string;
  destinationName: string;
  duration: string;
  startingPrice: number;
  priceDisplay: string;
  description: string;
  highlights: string[];
  itinerary: ItineraryItem[];
  inclusions: string[];
  exclusions: string[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function asItineraryArray(value: unknown): ItineraryItem[] {
  return Array.isArray(value) ? (value as ItineraryItem[]) : [];
}

export function mapPackageRow(row: PackageRow): PackageDto {
  return {
    id: row.id,
    destinationId: row.destination_id,
    slug: row.slug,
    name: row.name,
    destinationName: row.destination_name,
    duration: row.duration,
    startingPrice: row.starting_price,
    priceDisplay: row.price_display,
    description: row.description,
    highlights: asStringArray(row.highlights),
    itinerary: asItineraryArray(row.itinerary),
    inclusions: asStringArray(row.inclusions),
    exclusions: asStringArray(row.exclusions),
    imageUrl: row.image_url,
    imagePublicId: row.image_public_id,
    imageAlt: row.image_alt,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function resolveDestinationName(
  destinationId: string | null | undefined,
  fallbackName: string
): Promise<string> {
  if (!destinationId) {
    return fallbackName;
  }

  const destination = await db<{ id: string; name: string }>("destinations")
    .where({ id: destinationId })
    .first("id", "name");

  if (!destination) {
    throw new AppError("Selected destination does not exist", 400);
  }

  return destination.name;
}

export async function listPublicPackages(
  filters?: ListPublicPackagesQuery
): Promise<PackageDto[]> {
  const query = db<PackageRow>("packages")
    .leftJoin("destinations", "packages.destination_id", "destinations.id")
    .where("packages.is_active", true)
    .select("packages.*")
    .orderBy([
      { column: "packages.display_order", order: "asc" },
      { column: "packages.created_at", order: "asc" },
    ]);

  if (filters?.featured !== undefined) {
    query.andWhere("packages.is_featured", filters.featured);
  }

  if (filters?.destination) {
    const dest = filters.destination;
    query.andWhere((qb) => {
      qb.whereRaw("LOWER(destinations.slug) = LOWER(?)", [dest]).orWhereRaw(
        "LOWER(packages.destination_name) = LOWER(?)",
        [dest]
      );
    });
  }

  if (filters?.search) {
    const pattern = `%${filters.search}%`;
    query.andWhere((qb) => {
      qb.whereILike("packages.name", pattern)
        .orWhereILike("packages.destination_name", pattern)
        .orWhereILike("packages.description", pattern);
    });
  }

  const rows = await query;
  return rows.map(mapPackageRow);
}

export async function getPublicPackageBySlug(slug: string): Promise<PackageDto> {
  const row = await db<PackageRow>("packages")
    .where({ slug, is_active: true })
    .first();

  if (!row) {
    throw new AppError("Tour package not found", 404);
  }

  return mapPackageRow(row);
}

export async function listAdminPackages(
  filters?: ListAdminPackagesQuery
): Promise<PackageDto[]> {
  const query = db<PackageRow>("packages").orderBy([
    { column: "display_order", order: "asc" },
    { column: "created_at", order: "desc" },
  ]);

  if (filters?.destinationId) {
    query.where({ destination_id: filters.destinationId });
  }

  const rows = await query;
  return rows.map(mapPackageRow);
}

export async function getAdminPackageById(id: string): Promise<PackageDto> {
  const row = await db<PackageRow>("packages").where({ id }).first();
  if (!row) {
    throw new AppError("Tour package not found", 404);
  }
  return mapPackageRow(row);
}

export async function createPackage(
  input: CreatePackageBody
): Promise<PackageDto> {
  const slug = input.slug ? input.slug : toSlug(input.name);
  if (!slug) {
    throw new AppError("Could not derive a valid slug from package name", 400);
  }

  const destinationName = await resolveDestinationName(
    input.destinationId,
    input.destinationName
  );
  const priceDisplay =
    input.priceDisplay ?? formatInrAmount(input.startingPrice);

  const [created] = await db<PackageRow>("packages")
    .insert({
      destination_id: input.destinationId ?? null,
      slug,
      name: input.name,
      destination_name: destinationName,
      duration: input.duration,
      starting_price: input.startingPrice,
      price_display: priceDisplay,
      description: input.description,
      highlights: JSON.stringify(input.highlights),
      itinerary: JSON.stringify(input.itinerary),
      inclusions: JSON.stringify(input.inclusions),
      exclusions: JSON.stringify(input.exclusions),
      image_url: input.imageUrl,
      image_public_id: input.imagePublicId ?? null,
      image_alt: input.imageAlt,
      is_featured: input.isFeatured,
      is_active: input.isActive,
      display_order: input.displayOrder,
    })
    .returning("*");

  return mapPackageRow(created);
}

export async function updatePackage(
  id: string,
  input: UpdatePackageBody
): Promise<PackageDto> {
  const existing = await db<PackageRow>("packages").where({ id }).first();
  if (!existing) {
    throw new AppError("Tour package not found", 404);
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date(),
  };

  if (input.destinationId !== undefined) {
    updates.destination_id = input.destinationId;
    if (input.destinationId !== null && input.destinationName === undefined) {
      updates.destination_name = await resolveDestinationName(
        input.destinationId,
        existing.destination_name
      );
    } else if (input.destinationId !== null && input.destinationName !== undefined) {
      updates.destination_name = await resolveDestinationName(
        input.destinationId,
        input.destinationName
      );
    }
  }
  if (input.destinationName !== undefined && input.destinationId === undefined) {
    updates.destination_name = input.destinationName;
  } else if (
    input.destinationId === null &&
    input.destinationName !== undefined
  ) {
    updates.destination_name = input.destinationName;
  }

  if (input.name !== undefined) updates.name = input.name;
  if (input.slug !== undefined) updates.slug = input.slug;
  if (input.duration !== undefined) updates.duration = input.duration;
  if (input.startingPrice !== undefined)
    updates.starting_price = input.startingPrice;
  if (input.priceDisplay !== undefined) {
    updates.price_display = input.priceDisplay;
  } else if (input.startingPrice !== undefined) {
    updates.price_display = formatInrAmount(input.startingPrice);
  }
  if (input.description !== undefined) updates.description = input.description;
  if (input.highlights !== undefined)
    updates.highlights = JSON.stringify(input.highlights);
  if (input.itinerary !== undefined)
    updates.itinerary = JSON.stringify(input.itinerary);
  if (input.inclusions !== undefined)
    updates.inclusions = JSON.stringify(input.inclusions);
  if (input.exclusions !== undefined)
    updates.exclusions = JSON.stringify(input.exclusions);
  if (input.imageUrl !== undefined) updates.image_url = input.imageUrl;
  if (input.imagePublicId !== undefined)
    updates.image_public_id = input.imagePublicId;
  if (input.imageAlt !== undefined) updates.image_alt = input.imageAlt;
  if (input.isFeatured !== undefined) updates.is_featured = input.isFeatured;
  if (input.isActive !== undefined) updates.is_active = input.isActive;
  if (input.displayOrder !== undefined)
    updates.display_order = input.displayOrder;

  const [updated] = await db<PackageRow>("packages")
    .where({ id })
    .update(updates)
    .returning("*");

  return mapPackageRow(updated);
}

export async function deletePackage(id: string): Promise<void> {
  const deletedCount = await db<PackageRow>("packages").where({ id }).del();
  if (deletedCount === 0) {
    throw new AppError("Tour package not found", 404);
  }
}
