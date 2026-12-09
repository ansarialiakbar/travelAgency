import { db } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import type {
  CreateEnquiryBody,
  EnquiryStatus,
  ListAdminEnquiriesQuery,
  UpdateEnquiryBody,
} from "./enquiries.schema";

export interface EnquiryRow {
  id: string;
  package_id: string | null;
  package_name?: string | null;
  full_name: string;
  mobile_number: string;
  destination: string;
  travel_date: Date | string;
  travellers: number;
  message: string | null;
  status: EnquiryStatus;
  admin_notes: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface EnquiryDto {
  id: string;
  packageId: string | null;
  packageName: string | null;
  fullName: string;
  mobileNumber: string;
  destination: string;
  travelDate: string;
  travellers: number;
  message: string | null;
  status: EnquiryStatus;
  adminNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnquiryStatsDto {
  total: number;
  new: number;
  contacted: number;
  quoted: number;
  closed: number;
}

function formatDateOnly(value: Date | string): string {
  if (value instanceof Date) {
    const yyyy = value.getFullYear();
    const mm = String(value.getMonth() + 1).padStart(2, "0");
    const dd = String(value.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }
  return String(value).slice(0, 10);
}

export function mapEnquiryRow(row: EnquiryRow): EnquiryDto {
  return {
    id: row.id,
    packageId: row.package_id,
    packageName: row.package_name ?? null,
    fullName: row.full_name,
    mobileNumber: row.mobile_number,
    destination: row.destination,
    travelDate: formatDateOnly(row.travel_date),
    travellers: row.travellers,
    message: row.message,
    status: row.status,
    adminNotes: row.admin_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createEnquiry(
  input: CreateEnquiryBody
): Promise<EnquiryDto> {
  let packageName: string | null = null;

  if (input.packageId) {
    const pkg = await db<{ id: string; name: string }>("packages")
      .where({ id: input.packageId })
      .first("id", "name");

    if (!pkg) {
      throw new AppError("Selected tour package does not exist", 400);
    }
    packageName = pkg.name;
  }

  const [created] = await db<EnquiryRow>("enquiries")
    .insert({
      package_id: input.packageId ?? null,
      full_name: input.fullName,
      mobile_number: input.mobileNumber,
      destination: input.destination,
      travel_date: input.travelDate,
      travellers: input.travellers,
      message: input.message ?? null,
      status: "new",
    })
    .returning("*");

  return mapEnquiryRow({ ...created, package_name: packageName });
}

export async function listAdminEnquiries(
  filters?: ListAdminEnquiriesQuery
): Promise<EnquiryDto[]> {
  const query = db<EnquiryRow>("enquiries")
    .leftJoin("packages", "enquiries.package_id", "packages.id")
    .select("enquiries.*", "packages.name as package_name")
    .orderBy("enquiries.created_at", "desc");

  if (filters?.status) {
    query.where("enquiries.status", filters.status);
  }

  if (filters?.search) {
    const pattern = `%${filters.search}%`;
    query.andWhere((qb) => {
      qb.whereILike("enquiries.full_name", pattern)
        .orWhereILike("enquiries.mobile_number", pattern)
        .orWhereILike("enquiries.destination", pattern);
    });
  }

  const rows = await query;
  return rows.map(mapEnquiryRow);
}

export async function getAdminEnquiryStats(): Promise<EnquiryStatsDto> {
  const rows = await db("enquiries")
    .select("status")
    .count<{ status: EnquiryStatus; count: string }[]>("id as count")
    .groupBy("status");

  const stats: EnquiryStatsDto = {
    total: 0,
    new: 0,
    contacted: 0,
    quoted: 0,
    closed: 0,
  };

  for (const row of rows) {
    const count = Number(row.count);
    stats.total += count;
    if (row.status in stats) {
      stats[row.status] = count;
    }
  }

  return stats;
}

export async function getAdminEnquiryById(id: string): Promise<EnquiryDto> {
  const row = await db<EnquiryRow>("enquiries")
    .leftJoin("packages", "enquiries.package_id", "packages.id")
    .select("enquiries.*", "packages.name as package_name")
    .where("enquiries.id", id)
    .first();

  if (!row) {
    throw new AppError("Enquiry not found", 404);
  }

  return mapEnquiryRow(row);
}

export async function updateAdminEnquiry(
  id: string,
  input: UpdateEnquiryBody
): Promise<EnquiryDto> {
  const existing = await db<EnquiryRow>("enquiries").where({ id }).first("id");
  if (!existing) {
    throw new AppError("Enquiry not found", 404);
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date(),
  };

  if (input.status !== undefined) updates.status = input.status;
  if (input.adminNotes !== undefined) updates.admin_notes = input.adminNotes;

  await db<EnquiryRow>("enquiries").where({ id }).update(updates);
  return getAdminEnquiryById(id);
}

export async function deleteAdminEnquiry(id: string): Promise<void> {
  const deletedCount = await db<EnquiryRow>("enquiries").where({ id }).del();
  if (deletedCount === 0) {
    throw new AppError("Enquiry not found", 404);
  }
}
