import type { Knex } from "knex";
import { db, withTransaction } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import { formatInrAmount, toSlug } from "../../utils/slug";
import { safeCleanupCloudinaryImage } from "../uploads/uploads.service";
import type {
  CreateItineraryDayBody,
  CreatePackageBody,
  ItineraryItem,
  ListAdminPackagesQuery,
  ListPublicPackagesQuery,
  UpdateItineraryDayBody,
  UpdatePackageBody,
  UpdatePackageStatusBody,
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

function formatPriceByCurrency(amount: number, currency: string): string {
  const code = currency.toUpperCase();
  if (code === "INR") {
    return formatInrAmount(Math.round(amount));
  }
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${code} ${amount.toLocaleString("en-US")}`;
  }
}

export function mapPackageRow(
  row: PackageRow,
  itineraryOverride?: ItineraryItem[]
): PackageDto {
  const destination: PackageDestinationSummary | null =
    row.dest_ref_id &&
    row.dest_ref_slug &&
    row.dest_ref_name &&
    row.dest_ref_country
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

const ADMIN_SORT_COLUMNS: Record<ListAdminPackagesQuery["sortBy"], string> = {
  displayOrder: "packages.display_order",
  createdAt: "packages.created_at",
  price: "packages.price_per_person",
  title: "packages.name",
};

export async function listAdminPackages(
  filters: ListAdminPackagesQuery
): Promise<{
  packages: PackageDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const baseQuery = db<PackageRow>("packages").leftJoin(
    "destinations",
    "packages.destination_id",
    "destinations.id"
  );

  if (filters.destinationId) {
    baseQuery.where("packages.destination_id", filters.destinationId);
  }

  if (filters.status === "published") {
    baseQuery
      .where("packages.is_active", true)
      .andWhere("packages.is_published", true);
  } else if (filters.status === "unpublished") {
    baseQuery.andWhere((qb) => {
      qb.where("packages.is_active", false).orWhere(
        "packages.is_published",
        false
      );
    });
  }

  if (filters.search) {
    const pattern = `%${filters.search}%`;
    baseQuery.andWhere((qb) => {
      qb.whereILike("packages.name", pattern)
        .orWhereILike("packages.title", pattern)
        .orWhereILike("packages.destination_name", pattern)
        .orWhereILike("packages.slug", pattern);
    });
  }

  const countRow = await baseQuery
    .clone()
    .count<{ count: string }>("packages.id as count")
    .first();
  const total = Number(countRow?.count ?? 0);
  const page = filters.page;
  const limit = filters.limit;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;

  const sortCol = ADMIN_SORT_COLUMNS[filters.sortBy] ?? "packages.display_order";

  const [rows, itineraryRows] = await Promise.all([
    baseQuery
      .clone()
      .select(
        "packages.*",
        "destinations.id as dest_ref_id",
        "destinations.slug as dest_ref_slug",
        "destinations.name as dest_ref_name",
        "destinations.country as dest_ref_country"
      )
      .orderBy([
        { column: sortCol, order: filters.sortOrder },
        { column: "packages.created_at", order: "desc" },
      ])
      .limit(limit)
      .offset(offset),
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

  return {
    packages: rows.map((row) => {
      const normalized = itinerariesByPkg.get(row.id);
      return mapPackageRow(
        row,
        normalized && normalized.length > 0 ? normalized : undefined
      );
    }),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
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
  const canonicalTitle = (input.title ?? input.name ?? "").trim();
  const slug = input.slug ? input.slug : toSlug(canonicalTitle);
  if (!slug) {
    throw new AppError("Could not derive a valid slug from package title", 400);
  }

  const destinationName = await resolveDestinationName(
    input.destinationId,
    input.destinationName
  );

  const numericPrice = Number(input.pricePerPerson ?? input.startingPrice ?? 0);
  const intStartingPrice = Math.round(
    input.startingPrice ?? input.pricePerPerson ?? 0
  );
  const priceDisplay =
    input.priceDisplay ?? formatPriceByCurrency(numericPrice, input.currency);

  const durationDays = input.durationDays ?? 1;
  const durationNights = input.durationNights ?? Math.max(0, durationDays - 1);
  const durationLabel =
    input.duration ??
    `${durationDays} ${durationDays === 1 ? "Day" : "Days"} / ${durationNights} ${
      durationNights === 1 ? "Night" : "Nights"
    }`;

  const shortDesc =
    input.shortDescription ?? input.description ?? input.fullDescription ?? "";
  const fullDesc =
    input.fullDescription ?? input.description ?? input.shortDescription ?? "";
  const isPublished = input.isPublished ?? input.isActive;
  const isActive = input.isPublished !== undefined ? input.isPublished : input.isActive;

  return withTransaction(async (trx) => {
    const [created] = await trx<PackageRow>("packages")
      .insert({
        destination_id: input.destinationId ?? null,
        slug,
        name: canonicalTitle,
        title: canonicalTitle,
        destination_name: destinationName,
        duration: durationLabel,
        duration_days: durationDays,
        duration_nights: durationNights,
        starting_price: intStartingPrice,
        price_per_person: numericPrice,
        currency: input.currency.toUpperCase(),
        price_display: priceDisplay,
        description: shortDesc,
        short_description: shortDesc,
        full_description: fullDesc,
        highlights: JSON.stringify(input.highlights),
        itinerary: JSON.stringify(input.itinerary),
        gallery: JSON.stringify(input.gallery),
        inclusions: JSON.stringify(input.inclusions),
        exclusions: JSON.stringify(input.exclusions),
        image_url: input.imageUrl,
        image_public_id: input.imagePublicId ?? null,
        image_alt: input.imageAlt,
        is_featured: input.isFeatured,
        is_active: isActive,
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
    if (input.destinationId !== null) {
      updates.destination_name = await resolveDestinationName(
        input.destinationId,
        input.destinationName ?? existing.destination_name
      );
    }
  }
  if (
    input.destinationName !== undefined &&
    (input.destinationId === undefined || input.destinationId === null)
  ) {
    updates.destination_name = input.destinationName;
  }

  if (input.title !== undefined || input.name !== undefined) {
    const nextTitle = (input.title ?? input.name)!.trim();
    updates.name = nextTitle;
    updates.title = nextTitle;
  }
  if (input.slug !== undefined) updates.slug = input.slug;

  const nextDays = input.durationDays ?? existing.duration_days;
  const nextNights = input.durationNights ?? existing.duration_nights;
  if (input.durationDays !== undefined) updates.duration_days = input.durationDays;
  if (input.durationNights !== undefined)
    updates.duration_nights = input.durationNights;
  if (input.duration !== undefined) {
    updates.duration = input.duration;
  } else if (
    input.durationDays !== undefined ||
    input.durationNights !== undefined
  ) {
    updates.duration = `${nextDays} ${nextDays === 1 ? "Day" : "Days"} / ${nextNights} ${
      nextNights === 1 ? "Night" : "Nights"
    }`;
  }

  const nextCurrency = (input.currency ?? existing.currency ?? "INR").toUpperCase();
  if (input.currency !== undefined) updates.currency = nextCurrency;

  if (
    input.pricePerPerson !== undefined ||
    input.startingPrice !== undefined
  ) {
    const nextPrice = Number(
      input.pricePerPerson ?? input.startingPrice ?? existing.price_per_person
    );
    updates.price_per_person = nextPrice;
    updates.starting_price = Math.round(
      input.startingPrice ?? input.pricePerPerson ?? existing.starting_price
    );
    if (input.priceDisplay === undefined) {
      updates.price_display = formatPriceByCurrency(nextPrice, nextCurrency);
    }
  } else if (input.currency !== undefined && input.priceDisplay === undefined) {
    updates.price_display = formatPriceByCurrency(
      Number(existing.price_per_person || existing.starting_price),
      nextCurrency
    );
  }
  if (input.priceDisplay !== undefined) updates.price_display = input.priceDisplay;

  if (input.shortDescription !== undefined) {
    updates.short_description = input.shortDescription;
    if (input.description === undefined)
      updates.description = input.shortDescription;
  }
  if (input.fullDescription !== undefined) {
    updates.full_description = input.fullDescription;
  }
  if (input.description !== undefined) {
    updates.description = input.description;
    if (input.shortDescription === undefined)
      updates.short_description = input.description;
    if (input.fullDescription === undefined)
      updates.full_description = input.description;
  }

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
  if (input.isFeatured !== undefined) updates.is_featured = input.isFeatured;

  if (input.isPublished !== undefined) {
    updates.is_published = input.isPublished;
    updates.is_active = input.isPublished;
  } else if (input.isActive !== undefined) {
    updates.is_active = input.isActive;
    updates.is_published = input.isActive;
  }

  if (input.displayOrder !== undefined)
    updates.display_order = input.displayOrder;

  const result = await withTransaction(async (trx) => {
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

  if (
    existing.image_public_id &&
    existing.image_public_id !== result.imagePublicId
  ) {
    await safeCleanupCloudinaryImage(existing.image_public_id);
  }

  return result;
}

export async function updatePackageStatus(
  id: string,
  input: UpdatePackageStatusBody
): Promise<PackageDto> {
  const existing = await db<PackageRow>("packages").where({ id }).first("id");
  if (!existing) {
    throw new AppError("Tour package not found", 404);
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date(),
  };

  if (input.isPublished !== undefined) {
    updates.is_published = input.isPublished;
    updates.is_active = input.isPublished;
  }
  if (input.isFeatured !== undefined) {
    updates.is_featured = input.isFeatured;
  }

  const [updated] = await db<PackageRow>("packages")
    .where({ id })
    .update(updates)
    .returning("*");

  return mapPackageRow(updated);
}

export async function deletePackage(id: string): Promise<{
  archived: boolean;
  package?: PackageDto;
}> {
  const outcome = await withTransaction(async (trx) => {
    const existing = await trx<PackageRow>("packages").where({ id }).first();
    if (!existing) {
      throw new AppError("Tour package not found", 404);
    }

    const bookingRef = await trx("bookings")
      .where({ package_id: id })
      .first("id");

    if (bookingRef) {
      const [archived] = await trx<PackageRow>("packages")
        .where({ id })
        .update({
          is_active: false,
          is_published: false,
          is_featured: false,
          updated_at: new Date(),
        })
        .returning("*");

      return {
        archived: true,
        package: mapPackageRow(archived),
        cleanupPublicId: null as string | null,
      };
    }

    await trx<PackageRow>("packages").where({ id }).del();
    return {
      archived: false,
      cleanupPublicId: existing.image_public_id,
    };
  });

  if (!outcome.archived && outcome.cleanupPublicId) {
    await safeCleanupCloudinaryImage(outcome.cleanupPublicId);
  }

  return outcome.package
    ? { archived: outcome.archived, package: outcome.package }
    : { archived: outcome.archived };
}

export interface PackageItineraryDayDto {
  id: string;
  packageId: string;
  dayNumber: number;
  title: string;
  description: string;
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function mapItineraryDayRow(
  row: Record<string, unknown>
): PackageItineraryDayDto {
  return {
    id: String(row.id),
    packageId: String(row.package_id),
    dayNumber: Number(row.day_number),
    title: String(row.title),
    description: String(row.description),
    imageUrl: row.image_url != null ? String(row.image_url) : null,
    createdAt: row.created_at as Date,
    updatedAt: row.updated_at as Date,
  };
}

async function syncPackageJsonItinerary(
  trx: Knex.Transaction,
  packageId: string
): Promise<PackageItineraryDayDto[]> {
  const rows = await trx("package_itineraries")
    .where({ package_id: packageId })
    .orderBy("day_number", "asc");

  const dtoList = rows.map(mapItineraryDayRow);
  const compactJson: ItineraryItem[] = dtoList.map((d) => ({
    day: d.dayNumber,
    title: d.title,
    description: d.description,
    imageUrl: d.imageUrl,
  }));

  await trx("packages")
    .where({ id: packageId })
    .update({
      itinerary: JSON.stringify(compactJson),
      updated_at: new Date(),
    });

  return dtoList;
}

export async function listPackageItineraryDays(packageId: string): Promise<{
  package: {
    id: string;
    slug: string;
    title: string;
    duration: string;
    isPublished: boolean;
  };
  days: PackageItineraryDayDto[];
}> {
  const pkg = await db<PackageRow>("packages")
    .where({ id: packageId })
    .first("id", "slug", "title", "name", "duration", "is_published", "itinerary");

  if (!pkg) {
    throw new AppError("Tour package not found", 404);
  }

  let rows = await db("package_itineraries")
    .where({ package_id: packageId })
    .orderBy("day_number", "asc");

  // Hydrate normalized table from legacy JSON itinerary if empty
  if (rows.length === 0) {
    const legacyItems = asItineraryArray(pkg.itinerary);
    if (legacyItems.length > 0) {
      rows = await withTransaction(async (trx) => {
        const seen = new Set<number>();
        let nextDay = 1;
        for (const item of legacyItems) {
          let dayNum = item.day >= 1 ? item.day : nextDay;
          while (seen.has(dayNum)) {
            dayNum += 1;
          }
          seen.add(dayNum);
          nextDay = dayNum + 1;
          await trx("package_itineraries").insert({
            package_id: packageId,
            day_number: dayNum,
            title: item.title,
            description: item.description,
            image_url: item.imageUrl ?? null,
          });
        }
        return trx("package_itineraries")
          .where({ package_id: packageId })
          .orderBy("day_number", "asc");
      });
    }
  }

  return {
    package: {
      id: pkg.id,
      slug: pkg.slug,
      title: pkg.title ?? pkg.name,
      duration: pkg.duration,
      isPublished: pkg.is_published,
    },
    days: rows.map(mapItineraryDayRow),
  };
}

export async function createPackageItineraryDay(
  packageId: string,
  input: CreateItineraryDayBody
): Promise<PackageItineraryDayDto[]> {
  return withTransaction(async (trx) => {
    const pkg = await trx("packages").where({ id: packageId }).first("id");
    if (!pkg) {
      throw new AppError("Tour package not found", 404);
    }

    let resolvedDayNumber = input.dayNumber;
    if (resolvedDayNumber === undefined) {
      const maxRow = await trx("package_itineraries")
        .where({ package_id: packageId })
        .max<{ max_day: number | null }>("day_number as max_day")
        .first();
      resolvedDayNumber = Number(maxRow?.max_day ?? 0) + 1;
    } else {
      const conflict = await trx("package_itineraries")
        .where({ package_id: packageId, day_number: resolvedDayNumber })
        .first("id");
      if (conflict) {
        throw new AppError(
          `Day ${resolvedDayNumber} already exists for this package. Choose another day number or use reorder.`,
          409
        );
      }
    }

    await trx("package_itineraries").insert({
      package_id: packageId,
      day_number: resolvedDayNumber,
      title: input.title,
      description: input.description,
      image_url: input.imageUrl ?? null,
    });

    return syncPackageJsonItinerary(trx, packageId);
  });
}

export async function updatePackageItineraryDay(
  packageId: string,
  dayId: string,
  input: UpdateItineraryDayBody
): Promise<PackageItineraryDayDto[]> {
  return withTransaction(async (trx) => {
    const existing = await trx("package_itineraries")
      .where({ id: dayId, package_id: packageId })
      .forUpdate()
      .first();

    if (!existing) {
      throw new AppError("Itinerary day not found for this package", 404);
    }

    if (
      input.dayNumber !== undefined &&
      input.dayNumber !== existing.day_number
    ) {
      const conflict = await trx("package_itineraries")
        .where({ package_id: packageId, day_number: input.dayNumber })
        .whereNot({ id: dayId })
        .first("id");
      if (conflict) {
        throw new AppError(
          `Day ${input.dayNumber} already exists for this package. Use reorder controls to swap positions cleanly.`,
          409
        );
      }
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date(),
    };
    if (input.dayNumber !== undefined) updates.day_number = input.dayNumber;
    if (input.title !== undefined) updates.title = input.title;
    if (input.description !== undefined) updates.description = input.description;
    if (input.imageUrl !== undefined) updates.image_url = input.imageUrl;

    await trx("package_itineraries").where({ id: dayId }).update(updates);
    return syncPackageJsonItinerary(trx, packageId);
  });
}

export async function deletePackageItineraryDay(
  packageId: string,
  dayId: string
): Promise<PackageItineraryDayDto[]> {
  return withTransaction(async (trx) => {
    const deleted = await trx("package_itineraries")
      .where({ id: dayId, package_id: packageId })
      .del();

    if (deleted === 0) {
      throw new AppError("Itinerary day not found for this package", 404);
    }

    // Resequence remaining days cleanly to 1..N without leaving gaps
    const remaining = await trx("package_itineraries")
      .where({ package_id: packageId })
      .orderBy("day_number", "asc")
      .select("id");

    if (remaining.length > 0) {
      await trx("package_itineraries")
        .where({ package_id: packageId })
        .update({ day_number: trx.raw("day_number + 10000") });

      for (let idx = 0; idx < remaining.length; idx++) {
        await trx("package_itineraries")
          .where({ id: remaining[idx].id })
          .update({ day_number: idx + 1, updated_at: new Date() });
      }
    }

    return syncPackageJsonItinerary(trx, packageId);
  });
}

export async function reorderPackageItineraryDays(
  packageId: string,
  orderedDayIds: string[]
): Promise<PackageItineraryDayDto[]> {
  return withTransaction(async (trx) => {
    const existingRows = await trx("package_itineraries")
      .where({ package_id: packageId })
      .forUpdate()
      .select("id");

    if (existingRows.length === 0) {
      throw new AppError("No itinerary days found for this package", 404);
    }

    const existingIds = new Set(existingRows.map((r) => String(r.id)));
    if (
      orderedDayIds.length !== existingIds.size ||
      orderedDayIds.some((id) => !existingIds.has(id))
    ) {
      throw new AppError(
        "Reorder list must include every itinerary day for this package exactly once.",
        400
      );
    }

    // Shift to temporary offset first so UNIQUE(package_id, day_number) never conflicts mid-update
    await trx("package_itineraries")
      .where({ package_id: packageId })
      .update({ day_number: trx.raw("day_number + 10000") });

    for (let idx = 0; idx < orderedDayIds.length; idx++) {
      await trx("package_itineraries")
        .where({ id: orderedDayIds[idx], package_id: packageId })
        .update({
          day_number: idx + 1,
          updated_at: new Date(),
        });
    }

    return syncPackageJsonItinerary(trx, packageId);
  });
}
