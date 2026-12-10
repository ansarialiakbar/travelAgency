import crypto from "node:crypto";
import { db, withTransaction } from "../../config/db";
import { isOwnerRole } from "../../middleware/auth.middleware";
import { AppError } from "../../middleware/error.middleware";
import {
  sendEnquiryAssignedEmailNotification,
  sendNewEnquiryEmailNotification,
} from "../../services/email/email.service";
import { createNotificationSafely } from "../notifications/notifications.service";
import type {
  CreateEnquiryBody,
  CreateEnquiryNoteBody,
  EnquiryStatus,
  ListAdminEnquiriesQuery,
  UpdateEnquiryBody,
} from "./enquiries.schema";

export interface EnquiryRow {
  id: string;
  enquiry_reference: string;
  customer_id: string | null;
  destination_id: string | null;
  package_id: string | null;
  assigned_admin_id: string | null;
  package_name?: string | null;
  destination_slug?: string | null;
  assigned_admin_name?: string | null;
  assigned_admin_email?: string | null;
  customer_full_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  full_name: string;
  mobile_number: string;
  email: string | null;
  destination: string;
  travel_date: Date | string;
  travellers: number;
  message: string | null;
  status: EnquiryStatus;
  admin_notes: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface EnquiryNoteDto {
  id: string;
  enquiryId: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  note: string;
  createdAt: Date;
}

export interface EnquiryDto {
  id: string;
  enquiryReference: string;
  customerId: string | null;
  destinationId: string | null;
  packageId: string | null;
  packageName: string | null;
  assignedAdminId: string | null;
  assignedAdminName: string | null;
  fullName: string;
  mobileNumber: string;
  email: string | null;
  destination: string;
  travelDate: string;
  travellers: number;
  message: string | null;
  status: EnquiryStatus;
  adminNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnquiryDetailDto extends EnquiryDto {
  customer: {
    id: string;
    fullName: string;
    phone: string;
    email: string | null;
  } | null;
  assignedAdmin: {
    id: string;
    name: string;
    email: string;
  } | null;
  notes: EnquiryNoteDto[];
}

export interface PublicEnquiryReceiptDto {
  id: string;
  enquiryReference: string;
  fullName: string;
  mobileNumber: string;
  email: string | null;
  destination: string;
  packageId: string | null;
  packageName: string | null;
  travelDate: string;
  travellers: number;
  status: EnquiryStatus;
  createdAt: Date;
}

export interface EnquiryStatsDto {
  total: number;
  new: number;
  contacted: number;
  follow_up: number;
  quoted: number;
  converted: number;
  cancelled: number;
  closed: number;
}

export interface AssignableAdminDto {
  id: string;
  name: string;
  email: string;
  role: string;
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

function generateEnquiryReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ENQ-${datePart}-${randPart}`;
}

export function mapEnquiryRow(row: EnquiryRow): EnquiryDto {
  return {
    id: row.id,
    enquiryReference: row.enquiry_reference,
    customerId: row.customer_id ?? null,
    destinationId: row.destination_id ?? null,
    packageId: row.package_id ?? null,
    packageName: row.package_name ?? null,
    assignedAdminId: row.assigned_admin_id ?? null,
    assignedAdminName: row.assigned_admin_name ?? null,
    fullName: row.full_name,
    mobileNumber: row.mobile_number,
    email: row.email ?? null,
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
): Promise<PublicEnquiryReceiptDto> {
  const receipt = await withTransaction(async (trx) => {
    let packageName: string | null = null;
    let resolvedDestinationId: string | null = input.destinationId ?? null;

    if (input.packageId) {
      const pkg = await trx<{
        id: string;
        name: string;
        title: string | null;
        destination_id: string | null;
      }>("packages")
        .where({ id: input.packageId })
        .first("id", "name", "title", "destination_id");

      if (!pkg) {
        throw new AppError("Selected tour package does not exist", 400);
      }

      packageName = pkg.title ?? pkg.name;
      if (!resolvedDestinationId && pkg.destination_id) {
        resolvedDestinationId = pkg.destination_id;
      }
    }

    if (resolvedDestinationId) {
      const dest = await trx<{ id: string }>("destinations")
        .where({ id: resolvedDestinationId })
        .first("id");

      if (!dest) {
        throw new AppError("Selected destination does not exist", 400);
      }
    } else if (
      input.destination &&
      input.destination.toLowerCase() !== "custom / other destination"
    ) {
      const matchedDest = await trx<{ id: string }>("destinations")
        .whereILike("name", input.destination.trim())
        .first("id");

      if (matchedDest) {
        resolvedDestinationId = matchedDest.id;
      }
    }

    // Deduplicate customer strictly by normalized phone number without creating duplicates
    const existingCustomer = await trx<{
      id: string;
      phone: string;
      email: string | null;
    }>("customers")
      .where({ phone: input.mobileNumber })
      .first("id", "email");

    let customerId: string;

    if (existingCustomer) {
      customerId = existingCustomer.id;

      // Populate missing customer email only if unclaimed by another customer
      if (input.email && !existingCustomer.email) {
        const emailOwner = await trx("customers")
          .where({ email: input.email })
          .whereNot({ id: existingCustomer.id })
          .first("id");

        if (!emailOwner) {
          await trx("customers")
            .where({ id: existingCustomer.id })
            .update({ email: input.email, updated_at: new Date() });
        }
      }
    } else {
      let safeEmail: string | null = input.email ?? null;
      if (safeEmail) {
        const emailOwner = await trx("customers")
          .where({ email: safeEmail })
          .first("id");
        if (emailOwner) {
          // Keep unique constraint intact on customers while storing email on the enquiry
          safeEmail = null;
        }
      }

      const [newCustomer] = await trx("customers")
        .insert({
          full_name: input.fullName,
          phone: input.mobileNumber,
          email: safeEmail,
        })
        .returning("id");

      customerId = newCustomer.id;
    }

    const enquiryReference = generateEnquiryReference();

    const [created] = await trx<EnquiryRow>("enquiries")
      .insert({
        enquiry_reference: enquiryReference,
        customer_id: customerId,
        destination_id: resolvedDestinationId,
        package_id: input.packageId ?? null,
        full_name: input.fullName,
        mobile_number: input.mobileNumber,
        email: input.email ?? null,
        destination: input.destination,
        travel_date: input.travelDate,
        travellers: input.travellers,
        message: input.message ?? null,
        status: "new",
      })
      .returning("*");

    return {
      id: created.id,
      enquiryReference: created.enquiry_reference,
      fullName: created.full_name,
      mobileNumber: created.mobile_number,
      email: created.email ?? null,
      destination: created.destination,
      packageId: created.package_id,
      packageName,
      travelDate: formatDateOnly(created.travel_date),
      travellers: created.travellers,
      status: created.status,
      createdAt: created.created_at,
    };
  });

  await createNotificationSafely({
    recipientUserId: null,
    type: "new_enquiry",
    title: `New Enquiry ${receipt.enquiryReference}`,
    message: `${receipt.fullName} requested ${receipt.destination} for ${receipt.travellers} travellers (${receipt.travelDate}).`,
    link: `/admin/enquiries/${receipt.id}`,
  });

  void sendNewEnquiryEmailNotification({
    enquiryReference: receipt.enquiryReference,
    fullName: receipt.fullName,
    mobileNumber: receipt.mobileNumber,
    email: receipt.email,
    destination: receipt.destination,
    travelDate: receipt.travelDate,
    travellers: receipt.travellers,
  });

  return receipt;
}

export async function listAdminEnquiries(
  filters: Partial<ListAdminEnquiriesQuery> = {},
  actor?: { id: string; role: string }
): Promise<{
  enquiries: EnquiryDto[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  const baseQuery = db<EnquiryRow>("enquiries")
    .leftJoin("packages", "enquiries.package_id", "packages.id")
    .leftJoin("users", "enquiries.assigned_admin_id", "users.id")
    .leftJoin("customers", "enquiries.customer_id", "customers.id");

  if (actor && !isOwnerRole(actor.role)) {
    baseQuery.where("enquiries.assigned_admin_id", actor.id);
  }

  if (filters.status) {
    baseQuery.where("enquiries.status", filters.status);
  }

  if (filters.assignedAdminId === "unassigned") {
    baseQuery.whereNull("enquiries.assigned_admin_id");
  } else if (filters.assignedAdminId) {
    baseQuery.where("enquiries.assigned_admin_id", filters.assignedAdminId);
  }

  if (filters.dateFrom) {
    baseQuery.whereRaw("enquiries.created_at::date >= ?", [filters.dateFrom]);
  }

  if (filters.dateTo) {
    baseQuery.whereRaw("enquiries.created_at::date <= ?", [filters.dateTo]);
  }

  if (filters.search) {
    const pattern = `%${filters.search}%`;
    baseQuery.andWhere((qb) => {
      qb.whereILike("enquiries.full_name", pattern)
        .orWhereILike("enquiries.mobile_number", pattern)
        .orWhereILike("enquiries.email", pattern)
        .orWhereILike("enquiries.destination", pattern)
        .orWhereILike("enquiries.enquiry_reference", pattern)
        .orWhereILike("customers.full_name", pattern)
        .orWhereILike("customers.phone", pattern)
        .orWhereILike("customers.email", pattern);
    });
  }

  const countRow = await baseQuery
    .clone()
    .count<{ count: string }>("enquiries.id as count")
    .first();
  const total = Number(countRow?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const rows = await baseQuery
    .clone()
    .select(
      "enquiries.*",
      db.raw("COALESCE(packages.title, packages.name) as package_name"),
      "users.name as assigned_admin_name"
    )
    .orderBy("enquiries.created_at", "desc")
    .limit(limit)
    .offset(offset);

  return {
    enquiries: rows.map(mapEnquiryRow),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getAdminEnquiryStats(actor?: {
  id: string;
  role: string;
}): Promise<EnquiryStatsDto> {
  const query = db("enquiries")
    .select("status")
    .count<{ status: EnquiryStatus; count: string }[]>("id as count")
    .groupBy("status");

  if (actor && !isOwnerRole(actor.role)) {
    query.where("assigned_admin_id", actor.id);
  }

  const rows = await query;

  const stats: EnquiryStatsDto = {
    total: 0,
    new: 0,
    contacted: 0,
    follow_up: 0,
    quoted: 0,
    converted: 0,
    cancelled: 0,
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

export async function listEnquiryNotes(
  enquiryId: string,
  actor?: { id: string; role: string }
): Promise<EnquiryNoteDto[]> {
  const exists = await db("enquiries")
    .where({ id: enquiryId })
    .first("id", "assigned_admin_id");
  if (!exists) {
    throw new AppError("Enquiry not found", 404);
  }
  if (actor && !isOwnerRole(actor.role) && exists.assigned_admin_id !== actor.id) {
    throw new AppError("You can only view notes for enquiries assigned to you.", 403);
  }

  const rows = await db("enquiry_notes")
    .join("users", "enquiry_notes.admin_id", "users.id")
    .where("enquiry_notes.enquiry_id", enquiryId)
    .select(
      "enquiry_notes.id",
      "enquiry_notes.enquiry_id",
      "enquiry_notes.admin_id",
      "enquiry_notes.note",
      "enquiry_notes.created_at",
      "users.name as admin_name",
      "users.email as admin_email"
    )
    .orderBy("enquiry_notes.created_at", "desc");

  return rows.map((row) => ({
    id: row.id,
    enquiryId: row.enquiry_id,
    adminId: row.admin_id,
    adminName: row.admin_name,
    adminEmail: row.admin_email,
    note: row.note,
    createdAt: row.created_at,
  }));
}

export async function addEnquiryNote(
  enquiryId: string,
  actor: { id: string; role: string },
  input: CreateEnquiryNoteBody
): Promise<EnquiryNoteDto> {
  const exists = await db("enquiries")
    .where({ id: enquiryId })
    .first("id", "assigned_admin_id");
  if (!exists) {
    throw new AppError("Enquiry not found", 404);
  }
  if (!isOwnerRole(actor.role) && exists.assigned_admin_id !== actor.id) {
    throw new AppError(
      "You can only add follow-up notes to enquiries assigned to you.",
      403
    );
  }

  const admin = await db("users")
    .where({ id: actor.id, is_active: true })
    .first("id", "name", "email");
  if (!admin) {
    throw new AppError("Admin account not found or inactive", 401);
  }

  const [created] = await db("enquiry_notes")
    .insert({
      enquiry_id: enquiryId,
      admin_id: actor.id,
      note: input.note,
    })
    .returning(["id", "enquiry_id", "admin_id", "note", "created_at"]);

  return {
    id: created.id,
    enquiryId: created.enquiry_id,
    adminId: created.admin_id,
    adminName: admin.name,
    adminEmail: admin.email,
    note: created.note,
    createdAt: created.created_at,
  };
}

export async function getAdminEnquiryById(
  id: string,
  actor?: { id: string; role: string }
): Promise<EnquiryDetailDto> {
  const row = await db<EnquiryRow>("enquiries")
    .leftJoin("packages", "enquiries.package_id", "packages.id")
    .leftJoin("users", "enquiries.assigned_admin_id", "users.id")
    .leftJoin("customers", "enquiries.customer_id", "customers.id")
    .select(
      "enquiries.*",
      db.raw("COALESCE(packages.title, packages.name) as package_name"),
      "users.name as assigned_admin_name",
      "users.email as assigned_admin_email",
      "customers.full_name as customer_full_name",
      "customers.phone as customer_phone",
      "customers.email as customer_email"
    )
    .where("enquiries.id", id)
    .first();

  if (!row) {
    throw new AppError("Enquiry not found", 404);
  }

  if (actor && !isOwnerRole(actor.role) && row.assigned_admin_id !== actor.id) {
    throw new AppError("You can only view enquiries assigned to you.", 403);
  }

  const notes = await listEnquiryNotes(id, actor);
  const base = mapEnquiryRow(row);

  return {
    ...base,
    customer: row.customer_id
      ? {
          id: row.customer_id,
          fullName: row.customer_full_name ?? row.full_name,
          phone: row.customer_phone ?? row.mobile_number,
          email: row.customer_email ?? row.email ?? null,
        }
      : null,
    assignedAdmin: row.assigned_admin_id
      ? {
          id: row.assigned_admin_id,
          name: row.assigned_admin_name ?? "Admin",
          email: row.assigned_admin_email ?? "",
        }
      : null,
    notes,
  };
}

export async function updateAdminEnquiry(
  id: string,
  input: UpdateEnquiryBody,
  actor?: { id: string; role: string }
): Promise<EnquiryDetailDto> {
  const existing = await db<EnquiryRow>("enquiries")
    .where({ id })
    .first(
      "id",
      "enquiry_reference",
      "full_name",
      "destination",
      "assigned_admin_id"
    );
  if (!existing) {
    throw new AppError("Enquiry not found", 404);
  }

  const owner = actor ? isOwnerRole(actor.role) : true;
  if (!owner && existing.assigned_admin_id !== actor?.id) {
    throw new AppError("You can only update enquiries assigned to you.", 403);
  }
  if (!owner && input.assignedAdminId !== undefined) {
    throw new AppError("Only agency owners can reassign enquiries.", 403);
  }
  if (!owner && input.status === "converted") {
    throw new AppError(
      "Only agency owners can mark enquiries as converted or create bookings.",
      403
    );
  }

  let assignedTarget: { id: string; name: string; email: string } | null = null;
  if (input.assignedAdminId) {
    const targetAdmin = await db("users")
      .where({ id: input.assignedAdminId, is_active: true })
      .first("id", "name", "email");
    if (!targetAdmin) {
      throw new AppError("Selected admin user is invalid or inactive", 400);
    }
    assignedTarget = targetAdmin;
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date(),
  };

  if (input.status !== undefined) updates.status = input.status;
  if (input.assignedAdminId !== undefined)
    updates.assigned_admin_id = input.assignedAdminId;
  if (input.adminNotes !== undefined) updates.admin_notes = input.adminNotes;

  await db<EnquiryRow>("enquiries").where({ id }).update(updates);

  if (
    assignedTarget &&
    assignedTarget.id !== existing.assigned_admin_id
  ) {
    await createNotificationSafely({
      recipientUserId: assignedTarget.id,
      type: "enquiry_assigned",
      title: `Enquiry ${existing.enquiry_reference} Assigned`,
      message: `Assigned to you: ${existing.full_name} (${existing.destination}).`,
      link: `/admin/enquiries/${existing.id}`,
    });

    void sendEnquiryAssignedEmailNotification({
      adminEmail: assignedTarget.email,
      adminName: assignedTarget.name,
      enquiryReference: existing.enquiry_reference,
      customerName: existing.full_name,
      destination: existing.destination,
    });
  }

  return getAdminEnquiryById(id, actor);
}

export async function deleteAdminEnquiry(id: string): Promise<void> {
  const deletedCount = await db<EnquiryRow>("enquiries").where({ id }).del();
  if (deletedCount === 0) {
    throw new AppError("Enquiry not found", 404);
  }
}

export async function listAssignableAdmins(): Promise<AssignableAdminDto[]> {
  return db("users")
    .where({ is_active: true })
    .select("id", "name", "email", "role")
    .orderBy("name", "asc");
}
