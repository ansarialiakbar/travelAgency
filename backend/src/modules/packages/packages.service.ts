import { db, withTransaction } from "../../config/db";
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
  title: string | null;
  destination_name: string;
  duration: string;
  duration_days: number;
  duration_nights: number;
  starting_price: number;
  price_per_person: string | number;
  currency: string;
  price_display: string;
  description: string;
  short_description: string | null;
  full_description: string | null;
  highlights: string[] | unknown;
  itinerary: ItineraryItem[] | unknown;
  gallery: string[] | unknown;
  inclusions: string[] | unknown;
  exclusions: string[] | unknown;
  image_url: string;
  image_public_id: string | null;
  image_alt: string;
  is_featured: boolean;
  is_active: boolean;
  is_published: boolean;
  display_order: number;
  created_at: Date;
  updated_at: Date;
  dest_ref_id?: string | null;
  dest_ref_slug?: string | null;
  dest_ref_name?: string | null;
  dest_ref_country?: string | null;
}

export interface PackageDestinationSummary {
  id: string;
  slug: string;
  name: string;
  country: string;
}

export interface PackageDto {
  id: string;
  destinationId: string | null;
  destination: PackageDestinationSummary | null;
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
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  itinerary: ItineraryItem[];
  gallery: string[];
  inclusions: string[];
  exclusions: string[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  isFeatured: boolean;
  isActive: boolean;
  isPublished: boolean;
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

export function mapPackageRow(
  row: PackageRow,
  itineraryOverride?: ItineraryItem[]
): PackageDto {
  const destination: PackageDestinationSummary | null =
    row.dest_ref_id && row.dest_ref_slug && row.dest_ref_name && row.dest_ref_country
      ? {
          id: row.dest_ref_id,
          slug: row.dest_ref_slug,
          name: row.dest_ref_name,
          country: row.dest_ref_country,
        }
      : null;

  return {
    id: row.id,
    destinationId: row.destination_id,
    destination,
    slug: row.slug,
    name: row.name,
    title: row.title ?? row.name,
    destinationName: row.destination_name,
    duration: row.duration,
    durationDays: row.duration_days ?? 1,
    durationNights: row.duration_nights ?? 0,
    startingPrice: row.starting_price,
    pricePerPerson: Number(row.price_per_person ?? row.starting_price),
    currency: row.currency ?? "INR",
    priceDisplay: row.price_display,
    description: row.description,
    shortDescription: row.short_description ?? row.description,
    fullDescription: row.full_description ?? row.description,
    highlights: asStringArray(row.highlights),
    itinerary: itineraryOverride ?? asItineraryArray(row.itinerary),
    gallery: asStringArray(row.gallery),
    inclusions: asStringArray(row.inclusions),
    exclusions: asStringArray(row.exclusions),
    imageUrl: row.image_url,
    imagePublicId: row.image_public_id,
    imageAlt: row.image_alt,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    isPublished: row.is_published,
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
  filters: ListPublicPackagesQuery
): Promise<{
  packages: PackageDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const baseQuery = db<PackageRow>("packages")
    .leftJoin("destinations", "packages.destination_id", "destinations.id")
    .where("packages.is_active", true)
    .andWhere("packages.is_published", true);

  if (filters.featured !== undefined) {
    baseQuery.andWhere("packages.is_featured", filters.featured);
  }

  if (filters.destination) {
    const dest = filters.destination;
    baseQuery.andWhere((qb) => {
      qb.whereRaw("LOWER(destinations.slug) = LOWER(?)", [dest]).orWhereRaw(
        "LOWER(packages.destination_name) = LOWER(?)",
        [dest]
      );
    });
  }

  if (filters.search) {
    const pattern = `%${filters.search}%`;
    baseQuery.andWhere((qb) => {
      qb.whereILike("packages.name", pattern)
        .orWhereILike("packages.title", pattern)
        .orWhereILike("packages.destination_name", pattern)
        .orWhereILike("packages.description", pattern);
    });
  }

  if (filters.minPrice !== undefined) {
    baseQuery.andWhereRaw(
      "COALESCE(NULLIF(packages.price_per_person, 0), packages.starting_price) >= ?",
      [filters.minPrice]
    );
  }

  if (filters.maxPrice !== undefined) {
    baseQuery.andWhereRaw(
      "COALESCE(NULLIF(packages.price_per_person, 0), packages.starting_price) <= ?",
      [filters.maxPrice]
    );
  }

  const countRow = await baseQuery
    .clone()
    .count<{ count: string }>("packages.id as count")
    .first();
  const total = Number(countRow?.count ?? 0);
  const limit = filters.limit;
  const page = filters.page;
  const offset = (page - 1) * limit;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const rows = await baseQuery
    .clone()
    .select(
      "packages.*",
      "destinations.id as dest_ref_id",
      "destinations.slug as dest_ref_slug",
      "destinations.name as dest_ref_name",
      "destinations.country as dest_ref_country"
    )
    .orderBy([
      { column: "packages.display_order", order: "asc" },
      { column: "packages.created_at", order: "asc" },
    ])
    .limit(limit)
    .offset(offset);

  return {
    packages: rows.map((row) => mapPackageRow(row)),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getPublicPackageBySlug(slug: string): Promise<PackageDto> {
  const row = await db<PackageRow>("packages")
    .leftJoin("destinations", "packages.destination_id", "destinations.id")
    .select(
      "packages.*",
      "destinations.id as dest_ref_id",
      "destinations.slug as dest_ref_slug",
      "destinations.name as dest_ref_name",
      "destinations.country as dest_ref_country"
    )
    .where("packages.slug", slug)
    .andWhere("packages.is_active", true)
    .andWhere("packages.is_published", true)
    .first();

  if (!row) {
    throw new AppError("Tour package not found", 404);
  }

  const itineraryRows = await db("package_itineraries")
    .where({ package_id: row.id })
    .orderBy("day_number", "asc")
    .select("day_number", "title", "description", "image_url");

  const normalizedItinerary: ItineraryItem[] | undefined =
    itineraryRows.length > 0
      ? itineraryRows.map((item) => ({
          day: item.day_number,
          title: item.title,
          description: item.description,
          imageUrl: item.image_url,
        }))
      : undefined;

  return mapPackageRow(row, normalizedItinerary);
}

export async function listAdminPackages(
  filters?: ListAdminPackagesQuery
): Promise<PackageDto[]> {
  const query = db<PackageRow>("packages")
    .leftJoin("destinations", "packages.destination_id", "destinations.id")
    .select(
      "packages.*",
      "destinations.id as dest_ref_id",
      "destinations.slug as dest_ref_slug",
      "destinations.name as dest_ref_name",
      "destinations.country as dest_ref_country"
    )
    .orderBy([
      { column: "packages.display_order", order: "asc" },
      { column: "packages.created_at", order: "desc" },
    ]);

  if (filters?.destinationId) {
    query.where("packages.destination_id", filters.destinationId);
  }

  const [rows, itineraryRows] = await Promise.all([
    query,
    db("package_itineraries")
      .orderBy("day_number", "asc")
      .select("package_id", "day_number", "title", "description", "image_url"),
  ]);

  const itinerariesByPkg = new Map<string, ItineraryItem[]>();
  for (const item of itineraryRows) {
    const list = itinerariesByPkg.get(item.package_id) ?? [];
    list.push({
      day: item.day_number,
      title: item.title,
      description: item.description,
      imageUrl: item.image_url,
    });
    itinerariesByPkg.set(item.package_id, list);
  }

  return rows.map((row) => {
    const normalized = itinerariesByPkg.get(row.id);
    return mapPackageRow(
      row,
      normalized && normalized.length > 0 ? normalized : undefined
    );
  });
}

export async function getAdminPackageById(id: string): Promise<PackageDto> {
  const row = await db<PackageRow>("packages")
    .leftJoin("destinations", "packages.destination_id", "destinations.id")
    .select(
      "packages.*",
      "destinations.id as dest_ref_id",
      "destinations.slug as dest_ref_slug",
      "destinations.name as dest_ref_name",
      "destinations.country as dest_ref_country"
    )
    .where("packages.id", id)
    .first();

  if (!row) {
    throw new AppError("Tour package not found", 404);
  }

  const itineraryRows = await db("package_itineraries")
    .where({ package_id: row.id })
    .orderBy("day_number", "asc")
    .select("day_number", "title", "description", "image_url");

  const normalized =
    itineraryRows.length > 0
      ? itineraryRows.map((item) => ({
          day: item.day_number,
          title: item.title,
          description: item.description,
          imageUrl: item.image_url,
        }))
      : undefined;

  return mapPackageRow(row, normalized);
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
  const isPublished = input.isPublished ?? input.isActive;

  return withTransaction(async (trx) => {
    const [created] = await trx<PackageRow>("packages")
      .insert({
        destination_id: input.destinationId ?? null,
        slug,
        name: input.name,
        title: input.title ?? input.name,
        destination_name: destinationName,
        duration: input.duration,
        duration_days: input.durationDays ?? 1,
        duration_nights: input.durationNights ?? 0,
        starting_price: input.startingPrice,
        price_per_person: input.pricePerPerson ?? input.startingPrice,
        currency: input.currency,
        price_display: priceDisplay,
        description: input.description,
        short_description: input.shortDescription ?? input.description,
        full_description: input.fullDescription ?? input.description,
        highlights: JSON.stringify(input.highlights),
        itinerary: JSON.stringify(input.itinerary),
        gallery: JSON.stringify(input.gallery),
        inclusions: JSON.stringify(input.inclusions),
        exclusions: JSON.stringify(input.exclusions),
        image_url: input.imageUrl,
        image_public_id: input.imagePublicId ?? null,
        image_alt: input.imageAlt,
        is_featured: input.isFeatured,
        is_active: input.isActive,
        is_published: isPublished,
        display_order: input.displayOrder,
      })
      .returning("*");

    if (input.itinerary.length > 0) {
      await trx("package_itineraries").insert(
        input.itinerary.map((item) => ({
          package_id: created.id,
          day_number: item.day,
          title: item.title,
          description: item.description,
          image_url: item.imageUrl ?? null,
        }))
      );
    }

    return mapPackageRow(created);
  });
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
    } else if (
      input.destinationId !== null &&
      input.destinationName !== undefined
    ) {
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

  if (input.name !== undefined) {
    updates.name = input.name;
    if (input.title === undefined) updates.title = input.name;
  }
  if (input.title !== undefined) updates.title = input.title;
  if (input.slug !== undefined) updates.slug = input.slug;
  if (input.duration !== undefined) updates.duration = input.duration;
  if (input.durationDays !== undefined)
    updates.duration_days = input.durationDays;
  if (input.durationNights !== undefined)
    updates.duration_nights = input.durationNights;
  if (input.startingPrice !== undefined) {
    updates.starting_price = input.startingPrice;
    if (input.pricePerPerson === undefined) {
      updates.price_per_person = input.startingPrice;
    }
  }
  if (input.pricePerPerson !== undefined)
    updates.price_per_person = input.pricePerPerson;
  if (input.currency !== undefined) updates.currency = input.currency;
  if (input.priceDisplay !== undefined) {
    updates.price_display = input.priceDisplay;
  } else if (input.startingPrice !== undefined) {
    updates.price_display = formatInrAmount(input.startingPrice);
  }
  if (input.description !== undefined) {
    updates.description = input.description;
    if (input.shortDescription === undefined)
      updates.short_description = input.description;
    if (input.fullDescription === undefined)
      updates.full_description = input.description;
  }
  if (input.shortDescription !== undefined)
    updates.short_description = input.shortDescription;
  if (input.fullDescription !== undefined)
    updates.full_description = input.fullDescription;
  if (input.highlights !== undefined)
    updates.highlights = JSON.stringify(input.highlights);
  if (input.itinerary !== undefined)
    updates.itinerary = JSON.stringify(input.itinerary);
  if (input.gallery !== undefined)
    updates.gallery = JSON.stringify(input.gallery);
  if (input.inclusions !== undefined)
    updates.inclusions = JSON.stringify(input.inclusions);
  if (input.exclusions !== undefined)
    updates.exclusions = JSON.stringify(input.exclusions);
  if (input.imageUrl !== undefined) updates.image_url = input.imageUrl;
  if (input.imagePublicId !== undefined)
    updates.image_public_id = input.imagePublicId;
  if (input.imageAlt !== undefined) updates.image_alt = input.imageAlt;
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

  return withTransaction(async (trx) => {
    const [updated] = await trx<PackageRow>("packages")
      .where({ id })
      .update(updates)
      .returning("*");

    if (input.itinerary !== undefined) {
      await trx("package_itineraries").where({ package_id: id }).del();
      if (input.itinerary.length > 0) {
        await trx("package_itineraries").insert(
          input.itinerary.map((item) => ({
            package_id: id,
            day_number: item.day,
            title: item.title,
            description: item.description,
            image_url: item.imageUrl ?? null,
          }))
        );
      }
    }

    return mapPackageRow(updated);
  });
}

export async function deletePackage(id: string): Promise<void> {
  const deletedCount = await db<PackageRow>("packages").where({ id }).del();
  if (deletedCount === 0) {
    throw new AppError("Tour package not found", 404);
  }
}
