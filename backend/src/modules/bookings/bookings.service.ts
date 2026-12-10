import type { Knex } from "knex";
import { db, withTransaction } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import { sendBookingConfirmationEmail } from "../../services/email/email.service";
import { createNotificationSafely } from "../notifications/notifications.service";
import type {
  BookingStatus,
  CreateBookingBody,
  CreateBookingPaymentBody,
  ListAdminBookingsQuery,
  PaymentMethod,
  PaymentStatus,
  UpdateBookingBody,
} from "./bookings.schema";

export interface BookingRow {
  id: string;
  booking_reference: string;
  enquiry_id: string | null;
  customer_id: string;
  package_id: string;
  travel_start_date: Date | string;
  travel_end_date: Date | string;
  travellers: number;
  agreed_total_amount: string | number;
  currency: string;
  status: BookingStatus;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string | null;
  package_name?: string;
  package_slug?: string;
  enquiry_reference?: string | null;
  amount_paid?: string | number;
  payment_count?: string | number;
}

export interface PaymentDto {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionReference: string | null;
  paidAt: Date | null;
  createdAt: Date;
}

export interface BookingDto {
  id: string;
  bookingReference: string;
  enquiryId: string | null;
  enquiryReference: string | null;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  packageId: string;
  packageName: string;
  packageSlug: string;
  travelStartDate: string;
  travelEndDate: string;
  travellers: number;
  agreedTotalAmount: number;
  amountPaid: number;
  remainingAmount: number;
  paymentCount: number;
  currency: string;
  status: BookingStatus;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDetailDto extends BookingDto {
  payments: PaymentDto[];
}

export interface BookingStatsDto {
  total: number;
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  totalAgreedAmount: number;
  totalCollectedAmount: number;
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

function roundCurrency(value: number): number {
  return Number(value.toFixed(2));
}

function mapPaymentRow(row: Record<string, unknown>): PaymentDto {
  return {
    id: String(row.id),
    bookingId: String(row.booking_id),
    amount: Number(row.amount),
    currency: String(row.currency),
    paymentMethod: row.payment_method as PaymentMethod,
    paymentStatus: row.payment_status as PaymentStatus,
    transactionReference:
      row.transaction_reference != null
        ? String(row.transaction_reference)
        : null,
    paidAt: (row.paid_at as Date | null) ?? null,
    createdAt: row.created_at as Date,
  };
}

function mapBookingRow(row: BookingRow): BookingDto {
  const agreed = roundCurrency(Number(row.agreed_total_amount ?? 0));
  const paid = roundCurrency(Number(row.amount_paid ?? 0));
  const remaining = Math.max(0, roundCurrency(agreed - paid));

  return {
    id: row.id,
    bookingReference: row.booking_reference,
    enquiryId: row.enquiry_id,
    enquiryReference: row.enquiry_reference ?? null,
    customerId: row.customer_id,
    customerName: row.customer_name ?? "",
    customerPhone: row.customer_phone ?? "",
    customerEmail: row.customer_email ?? null,
    packageId: row.package_id,
    packageName: row.package_name ?? "",
    packageSlug: row.package_slug ?? "",
    travelStartDate: formatDateOnly(row.travel_start_date),
    travelEndDate: formatDateOnly(row.travel_end_date),
    travellers: row.travellers,
    agreedTotalAmount: agreed,
    amountPaid: paid,
    remainingAmount: remaining,
    paymentCount: Number(row.payment_count ?? 0),
    currency: row.currency,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Generates an atomic, collision-safe yearly sequential reference (e.g. EWT-2026-0001)
 * inside the active database transaction using booking_reference_counters.
 */
async function generateNextBookingReference(
  trx: Knex.Transaction
): Promise<string> {
  const year = new Date().getUTCFullYear();
  const result = await trx.raw(
    `
      INSERT INTO booking_reference_counters (year, last_seq, updated_at)
      VALUES (?, 1, NOW())
      ON CONFLICT (year)
      DO UPDATE SET
        last_seq = booking_reference_counters.last_seq + 1,
        updated_at = NOW()
      RETURNING last_seq
    `,
    [year]
  );

  const nextSeq = Number(result.rows[0]?.last_seq ?? 1);
  return `EWT-${year}-${String(nextSeq).padStart(4, "0")}`;
}

async function computePaidTotal(
  queryBuilder: Knex | Knex.Transaction,
  bookingId: string
): Promise<number> {
  const row = await queryBuilder("payments")
    .where({ booking_id: bookingId })
    .select(
      queryBuilder.raw(
        `COALESCE(SUM(CASE
          WHEN payment_status = 'paid' THEN amount
          WHEN payment_status = 'refunded' THEN -amount
          ELSE 0
        END), 0) AS net_paid`
      )
    )
    .first();

  return roundCurrency(Number(row?.net_paid ?? 0));
}

function baseBookingsQuery(connection: Knex | Knex.Transaction = db) {
  return connection<BookingRow>("bookings")
    .join("customers", "bookings.customer_id", "customers.id")
    .join("packages", "bookings.package_id", "packages.id")
    .leftJoin("enquiries", "bookings.enquiry_id", "enquiries.id")
    .leftJoin("payments", "bookings.id", "payments.booking_id")
    .groupBy(
      "bookings.id",
      "customers.full_name",
      "customers.phone",
      "customers.email",
      "packages.title",
      "packages.name",
      "packages.slug",
      "enquiries.enquiry_reference"
    )
    .select(
      "bookings.*",
      "customers.full_name as customer_name",
      "customers.phone as customer_phone",
      "customers.email as customer_email",
      connection.raw("COALESCE(packages.title, packages.name) as package_name"),
      "packages.slug as package_slug",
      "enquiries.enquiry_reference as enquiry_reference",
      connection.raw(
        `COALESCE(SUM(CASE
          WHEN payments.payment_status = 'paid' THEN payments.amount
          WHEN payments.payment_status = 'refunded' THEN -payments.amount
          ELSE 0
        END), 0) AS amount_paid`
      ),
      connection.raw("COUNT(payments.id) AS payment_count")
    );
}

export async function listAdminBookings(
  filters: Partial<ListAdminBookingsQuery> = {}
): Promise<{
  bookings: BookingDto[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  const filterQuery = db("bookings")
    .join("customers", "bookings.customer_id", "customers.id")
    .join("packages", "bookings.package_id", "packages.id")
    .leftJoin("enquiries", "bookings.enquiry_id", "enquiries.id");

  if (filters.status) {
    filterQuery.where("bookings.status", filters.status);
  }

  if (filters.customerId) {
    filterQuery.where("bookings.customer_id", filters.customerId);
  }

  if (filters.search) {
    const pattern = `%${filters.search}%`;
    filterQuery.andWhere((qb) => {
      qb.whereILike("bookings.booking_reference", pattern)
        .orWhereILike("customers.full_name", pattern)
        .orWhereILike("customers.phone", pattern)
        .orWhereILike("packages.name", pattern)
        .orWhereILike("packages.title", pattern)
        .orWhereILike("enquiries.enquiry_reference", pattern);
    });
  }

  const countRow = await filterQuery
    .clone()
    .count<{ count: string }>("bookings.id as count")
    .first();
  const total = Number(countRow?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const dataQuery = baseBookingsQuery();
  if (filters.status) {
    dataQuery.where("bookings.status", filters.status);
  }
  if (filters.customerId) {
    dataQuery.where("bookings.customer_id", filters.customerId);
  }
  if (filters.search) {
    const pattern = `%${filters.search}%`;
    dataQuery.andWhere((qb) => {
      qb.whereILike("bookings.booking_reference", pattern)
        .orWhereILike("customers.full_name", pattern)
        .orWhereILike("customers.phone", pattern)
        .orWhereILike("packages.name", pattern)
        .orWhereILike("packages.title", pattern)
        .orWhereILike("enquiries.enquiry_reference", pattern);
    });
  }

  const rows = await dataQuery
    .orderBy("bookings.created_at", "desc")
    .limit(limit)
    .offset(offset);

  return {
    bookings: rows.map(mapBookingRow),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getAdminBookingStats(): Promise<BookingStatsDto> {
  const [statusRows, financeRow] = await Promise.all([
    db("bookings")
      .select("status")
      .count<{ status: BookingStatus; count: string }[]>("id as count")
      .groupBy("status"),
    db("bookings")
      .leftJoin("payments", "bookings.id", "payments.booking_id")
      .whereNot("bookings.status", "cancelled")
      .select(
        db.raw(
          "COALESCE(SUM(DISTINCT CASE WHEN bookings.status != 'cancelled' THEN bookings.agreed_total_amount ELSE 0 END), 0) AS agreed_sum"
        ),
        db.raw(
          `COALESCE(SUM(CASE
            WHEN payments.payment_status = 'paid' THEN payments.amount
            WHEN payments.payment_status = 'refunded' THEN -payments.amount
            ELSE 0
          END), 0) AS paid_sum`
        )
      )
      .first(),
  ]);

  const stats: BookingStatsDto = {
    total: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    totalAgreedAmount: 0,
    totalCollectedAmount: roundCurrency(Number(financeRow?.paid_sum ?? 0)),
  };

  for (const row of statusRows) {
    const count = Number(row.count);
    stats.total += count;
    if (row.status in stats) {
      stats[row.status] = count;
    }
  }

  const totalAgreedRow = await db("bookings")
    .whereNot({ status: "cancelled" })
    .sum<{ total: string }>("agreed_total_amount as total")
    .first();
  stats.totalAgreedAmount = roundCurrency(Number(totalAgreedRow?.total ?? 0));

  return stats;
}

export async function listBookingPayments(
  bookingId: string,
  connection: Knex | Knex.Transaction = db
): Promise<PaymentDto[]> {
  const exists = await connection("bookings").where({ id: bookingId }).first("id");
  if (!exists) {
    throw new AppError("Booking not found", 404);
  }

  const rows = await connection("payments")
    .where({ booking_id: bookingId })
    .orderByRaw("COALESCE(paid_at, created_at) DESC")
    .orderBy("created_at", "desc");

  return rows.map(mapPaymentRow);
}

export async function getAdminBookingById(
  id: string,
  connection: Knex | Knex.Transaction = db
): Promise<BookingDetailDto> {
  const row = await baseBookingsQuery(connection)
    .where("bookings.id", id)
    .first();

  if (!row) {
    throw new AppError("Booking not found", 404);
  }

  const payments = await listBookingPayments(id, connection);
  return {
    ...mapBookingRow(row),
    payments,
  };
}

export async function createBooking(
  input: CreateBookingBody
): Promise<BookingDetailDto> {
  const booking = await withTransaction(async (trx) => {
    const customer = await trx("customers")
      .where({ id: input.customerId })
      .first("id");
    if (!customer) {
      throw new AppError("Selected customer does not exist", 400);
    }

    const pkg = await trx<{ id: string; currency: string }>("packages")
      .where({ id: input.packageId })
      .first("id", "currency");
    if (!pkg) {
      throw new AppError("Selected tour package does not exist", 400);
    }

    if (input.enquiryId) {
      const enquiry = await trx("enquiries")
        .where({ id: input.enquiryId })
        .forUpdate()
        .first("id", "customer_id", "status");

      if (!enquiry) {
        throw new AppError("Selected enquiry does not exist", 400);
      }

      if (enquiry.customer_id && enquiry.customer_id !== input.customerId) {
        throw new AppError(
          "Selected customer does not match the linked enquiry's customer.",
          400
        );
      }

      // Mark originating enquiry as converted inside the same transaction
      await trx("enquiries")
        .where({ id: input.enquiryId })
        .update({
          status: "converted",
          updated_at: new Date(),
        });
    }

    const bookingReference = await generateNextBookingReference(trx);
    const currency = (input.currency || pkg.currency || "INR").toUpperCase();

    const [created] = await trx("bookings")
      .insert({
        booking_reference: bookingReference,
        enquiry_id: input.enquiryId ?? null,
        customer_id: input.customerId,
        package_id: input.packageId,
        travel_start_date: input.travelStartDate,
        travel_end_date: input.travelEndDate,
        travellers: input.travellers,
        agreed_total_amount: roundCurrency(input.agreedTotalAmount),
        currency,
        status: input.status ?? "pending",
        notes: input.notes ?? null,
      })
      .returning("id");

    return getAdminBookingById(created.id, trx);
  });

  await createNotificationSafely({
    recipientUserId: null,
    type: "booking_created",
    title: `Booking ${booking.bookingReference} Created`,
    message: `${booking.customerName} — ${booking.packageName} (${booking.currency} ${booking.agreedTotalAmount.toLocaleString("en-IN")})`,
    link: `/admin/bookings/${booking.id}`,
  });

  if (booking.status === "confirmed") {
    void sendBookingConfirmationEmail(booking);
  }

  return booking;
}

export async function updateAdminBooking(
  id: string,
  input: UpdateBookingBody
): Promise<BookingDetailDto> {
  const { previousStatus, updated } = await withTransaction(async (trx) => {
    const existing = await trx<BookingRow>("bookings")
      .where({ id })
      .forUpdate()
      .first();
    if (!existing) {
      throw new AppError("Booking not found", 404);
    }

    const nextStart =
      input.travelStartDate ?? formatDateOnly(existing.travel_start_date);
    const nextEnd =
      input.travelEndDate ?? formatDateOnly(existing.travel_end_date);

    if (nextEnd < nextStart) {
      throw new AppError(
        "Travel end date cannot be before travel start date.",
        400
      );
    }

    if (input.agreedTotalAmount !== undefined) {
      const currentPaid = await computePaidTotal(trx, id);
      if (roundCurrency(input.agreedTotalAmount) < currentPaid) {
        throw new AppError(
          `Agreed total amount (${roundCurrency(
            input.agreedTotalAmount
          )}) cannot be less than already paid amount (${currentPaid}).`,
          400
        );
      }
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date(),
    };

    if (input.travelStartDate !== undefined)
      updates.travel_start_date = input.travelStartDate;
    if (input.travelEndDate !== undefined)
      updates.travel_end_date = input.travelEndDate;
    if (input.travellers !== undefined) updates.travellers = input.travellers;
    if (input.agreedTotalAmount !== undefined)
      updates.agreed_total_amount = roundCurrency(input.agreedTotalAmount);
    if (input.currency !== undefined)
      updates.currency = input.currency.toUpperCase();
    if (input.status !== undefined) updates.status = input.status;
    if (input.notes !== undefined) updates.notes = input.notes;

    await trx("bookings").where({ id }).update(updates);
    const nextBooking = await getAdminBookingById(id, trx);
    return {
      previousStatus: existing.status,
      updated: nextBooking,
    };
  });

  if (updated.status === "confirmed" && previousStatus !== "confirmed") {
    void sendBookingConfirmationEmail(updated);
  }

  return updated;
}

export async function updateAdminBookingStatus(
  id: string,
  status: BookingStatus
): Promise<BookingDetailDto> {
  return updateAdminBooking(id, { status });
}

export async function addBookingPayment(
  bookingId: string,
  input: CreateBookingPaymentBody
): Promise<{ payment: PaymentDto; booking: BookingDetailDto }> {
  return withTransaction(async (trx) => {
    const booking = await trx<BookingRow>("bookings")
      .where({ id: bookingId })
      .forUpdate()
      .first();

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    const agreedTotal = roundCurrency(Number(booking.agreed_total_amount));
    const currentPaid = await computePaidTotal(trx, bookingId);
    const paymentAmount = roundCurrency(input.amount);

    if (input.paymentStatus === "paid") {
      const remaining = Math.max(0, roundCurrency(agreedTotal - currentPaid));
      if (paymentAmount > remaining) {
        throw new AppError(
          `Payment amount (${booking.currency} ${paymentAmount.toFixed(
            2
          )}) exceeds remaining balance (${booking.currency} ${remaining.toFixed(
            2
          )}).`,
          400
        );
      }
    } else if (input.paymentStatus === "refunded") {
      if (paymentAmount > currentPaid) {
        throw new AppError(
          `Refund amount (${booking.currency} ${paymentAmount.toFixed(
            2
          )}) exceeds total amount paid (${booking.currency} ${currentPaid.toFixed(
            2
          )}).`,
          400
        );
      }
    }

    if (input.transactionReference) {
      const existingRef = await trx("payments")
        .where({ transaction_reference: input.transactionReference })
        .first("id");
      if (existingRef) {
        throw new AppError(
          "A payment with this transaction reference already exists.",
          409
        );
      }
    }

    const resolvedPaidAt =
      input.paidAt !== undefined && input.paidAt !== null
        ? new Date(input.paidAt)
        : input.paymentStatus === "paid" || input.paymentStatus === "refunded"
          ? new Date()
          : null;

    const [createdRow] = await trx("payments")
      .insert({
        booking_id: bookingId,
        amount: paymentAmount,
        currency: booking.currency,
        payment_method: input.paymentMethod,
        payment_status: input.paymentStatus,
        transaction_reference: input.transactionReference ?? null,
        paid_at: resolvedPaidAt,
      })
      .returning("*");

    const updatedBooking = await getAdminBookingById(bookingId, trx);
    return {
      payment: mapPaymentRow(createdRow),
      booking: updatedBooking,
    };
  });
}
