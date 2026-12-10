import { db } from "../../config/db";
import { isOwnerRole } from "../../middleware/auth.middleware";
import { AppError } from "../../middleware/error.middleware";
import type { EnquiryStatus } from "../enquiries/enquiries.schema";
import type { ListCustomersQuery, UpdateCustomerBody } from "./customers.schema";

export interface CustomerRow {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  internal_notes: string | null;
  created_at: Date;
  updated_at: Date;
  enquiry_count?: string | number;
  booking_count?: string | number;
  last_enquiry_at?: Date | null;
}

export interface CustomerDto {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  internalNotes: string | null;
  enquiryCount: number;
  bookingCount: number;
  lastEnquiryAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerEnquiryHistoryItem {
  id: string;
  enquiryReference: string;
  destination: string;
  packageId: string | null;
  packageName: string | null;
  travelDate: string;
  travellers: number;
  status: EnquiryStatus;
  assignedAdminName: string | null;
  createdAt: Date;
}

export interface CustomerBookingHistoryItem {
  id: string;
  bookingReference: string;
  enquiryId: string | null;
  packageId: string;
  packageName: string;
  travelStartDate: string;
  travelEndDate: string;
  travellers: number;
  agreedTotalAmount: number;
  currency: string;
  status: string;
  notes: string | null;
  createdAt: Date;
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

function mapCustomerRow(row: CustomerRow): CustomerDto {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    internalNotes: row.internal_notes,
    enquiryCount: Number(row.enquiry_count ?? 0),
    bookingCount: Number(row.booking_count ?? 0),
    lastEnquiryAt: row.last_enquiry_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listAdminCustomers(
  filters: Partial<ListCustomersQuery> = {},
  actor?: { id: string; role: string }
): Promise<{
  customers: CustomerDto[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  const baseQuery = db<CustomerRow>("customers");

  if (actor && !isOwnerRole(actor.role)) {
    baseQuery.whereRaw(
      "EXISTS (SELECT 1 FROM enquiries e WHERE e.customer_id = customers.id AND e.assigned_admin_id = ?)",
      [actor.id]
    );
  }

  if (filters.search) {
    const pattern = `%${filters.search}%`;
    baseQuery.where((qb) => {
      qb.whereILike("customers.full_name", pattern)
        .orWhereILike("customers.phone", pattern)
        .orWhereILike("customers.email", pattern);
    });
  }

  const countRow = await baseQuery
    .clone()
    .count<{ count: string }>("customers.id as count")
    .first();
  const total = Number(countRow?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const rows = await baseQuery
    .clone()
    .select(
      "customers.*",
      db.raw(
        "(SELECT COUNT(*) FROM enquiries e WHERE e.customer_id = customers.id) AS enquiry_count"
      ),
      db.raw(
        "(SELECT COUNT(*) FROM bookings b WHERE b.customer_id = customers.id) AS booking_count"
      ),
      db.raw(
        "(SELECT MAX(e.created_at) FROM enquiries e WHERE e.customer_id = customers.id) AS last_enquiry_at"
      )
    )
    .orderByRaw("COALESCE((SELECT MAX(e.created_at) FROM enquiries e WHERE e.customer_id = customers.id), customers.created_at) DESC")
    .limit(limit)
    .offset(offset);

  return {
    customers: rows.map(mapCustomerRow),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getCustomerHistory(
  customerId: string,
  actor?: { id: string; role: string }
): Promise<{
  enquiries: CustomerEnquiryHistoryItem[];
  bookings: CustomerBookingHistoryItem[];
}> {
  const exists = await db("customers").where({ id: customerId }).first("id");
  if (!exists) {
    throw new AppError("Customer not found", 404);
  }

  const owner = actor ? isOwnerRole(actor.role) : true;
  if (!owner && actor) {
    const hasAssignedEnquiry = await db("enquiries")
      .where({ customer_id: customerId, assigned_admin_id: actor.id })
      .first("id");
    if (!hasAssignedEnquiry) {
      throw new AppError(
        "You can only view customers linked to your assigned enquiries.",
        403
      );
    }
  }

  const enquiryQuery = db("enquiries")
    .leftJoin("packages", "enquiries.package_id", "packages.id")
    .leftJoin("users", "enquiries.assigned_admin_id", "users.id")
    .where("enquiries.customer_id", customerId);

  if (!owner && actor) {
    enquiryQuery.andWhere("enquiries.assigned_admin_id", actor.id);
  }

  const [enquiryRows, bookingRows] = await Promise.all([
    enquiryQuery
      .select(
        "enquiries.id",
        "enquiries.enquiry_reference",
        "enquiries.destination",
        "enquiries.package_id",
        db.raw("COALESCE(packages.title, packages.name) as package_name"),
        "enquiries.travel_date",
        "enquiries.travellers",
        "enquiries.status",
        "users.name as assigned_admin_name",
        "enquiries.created_at"
      )
      .orderBy("enquiries.created_at", "desc"),
    owner
      ? db("bookings")
          .join("packages", "bookings.package_id", "packages.id")
          .where("bookings.customer_id", customerId)
          .select(
            "bookings.id",
            "bookings.booking_reference",
            "bookings.enquiry_id",
            "bookings.package_id",
            db.raw("COALESCE(packages.title, packages.name) as package_name"),
            "bookings.travel_start_date",
            "bookings.travel_end_date",
            "bookings.travellers",
            "bookings.agreed_total_amount",
            "bookings.currency",
            "bookings.status",
            "bookings.notes",
            "bookings.created_at"
          )
          .orderBy("bookings.created_at", "desc")
      : Promise.resolve([]),
  ]);

  return {
    enquiries: enquiryRows.map((row) => ({
      id: row.id,
      enquiryReference: row.enquiry_reference,
      destination: row.destination,
      packageId: row.package_id,
      packageName: row.package_name ?? null,
      travelDate: formatDateOnly(row.travel_date),
      travellers: row.travellers,
      status: row.status,
      assignedAdminName: row.assigned_admin_name ?? null,
      createdAt: row.created_at,
    })),
    bookings: bookingRows.map((row) => ({
      id: row.id,
      bookingReference: row.booking_reference,
      enquiryId: row.enquiry_id,
      packageId: row.package_id,
      packageName: row.package_name,
      travelStartDate: formatDateOnly(row.travel_start_date),
      travelEndDate: formatDateOnly(row.travel_end_date),
      travellers: row.travellers,
      agreedTotalAmount: Number(row.agreed_total_amount),
      currency: row.currency,
      status: row.status,
      notes: row.notes,
      createdAt: row.created_at,
    })),
  };
}

export async function getAdminCustomerById(
  id: string,
  actor?: { id: string; role: string }
): Promise<{
  customer: CustomerDto;
  enquiries: CustomerEnquiryHistoryItem[];
  bookings: CustomerBookingHistoryItem[];
}> {
  const history = await getCustomerHistory(id, actor);
  const row = await db<CustomerRow>("customers")
    .where({ id })
    .select(
      "customers.*",
      db.raw(
        "(SELECT COUNT(*) FROM enquiries e WHERE e.customer_id = customers.id) AS enquiry_count"
      ),
      db.raw(
        "(SELECT COUNT(*) FROM bookings b WHERE b.customer_id = customers.id) AS booking_count"
      ),
      db.raw(
        "(SELECT MAX(e.created_at) FROM enquiries e WHERE e.customer_id = customers.id) AS last_enquiry_at"
      )
    )
    .first();

  if (!row) {
    throw new AppError("Customer not found", 404);
  }

  return {
    customer: mapCustomerRow(row),
    ...history,
  };
}

export async function updateAdminCustomer(
  id: string,
  input: UpdateCustomerBody
): Promise<CustomerDto> {
  const existing = await db<CustomerRow>("customers").where({ id }).first();
  if (!existing) {
    throw new AppError("Customer not found", 404);
  }

  if (input.phone && input.phone !== existing.phone) {
    const conflictPhone = await db("customers")
      .where({ phone: input.phone })
      .whereNot({ id })
      .first("id");
    if (conflictPhone) {
      throw new AppError(
        "Another customer already uses this mobile number.",
        409
      );
    }
  }

  if (input.email && input.email !== existing.email) {
    const conflictEmail = await db("customers")
      .where({ email: input.email })
      .whereNot({ id })
      .first("id");
    if (conflictEmail) {
      throw new AppError(
        "Another customer already uses this email address.",
        409
      );
    }
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date(),
  };

  if (input.fullName !== undefined) updates.full_name = input.fullName;
  if (input.phone !== undefined) updates.phone = input.phone;
  if (input.email !== undefined) updates.email = input.email;
  if (input.internalNotes !== undefined)
    updates.internal_notes = input.internalNotes;

  await db<CustomerRow>("customers").where({ id }).update(updates);

  const detail = await getAdminCustomerById(id);
  return detail.customer;
}
