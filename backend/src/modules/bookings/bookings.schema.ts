import { z } from "zod";

export const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_METHODS = [
  "upi",
  "bank_transfer",
  "card",
  "cash",
  "cheque",
  "other",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = [
  "paid",
  "pending",
  "failed",
  "refunded",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const listAdminBookingsQuerySchema = z.object({
  status: z.enum(BOOKING_STATUSES).optional(),
  customerId: z.string().uuid("Invalid customer ID").optional(),
  search: z.string().trim().min(1).max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createBookingBodySchema = z
  .object({
    enquiryId: z.string().uuid("Invalid enquiry ID").nullable().optional(),
    customerId: z.string().uuid("Invalid customer ID"),
    packageId: z.string().uuid("Invalid package ID"),
    travelStartDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "Travel start date must be YYYY-MM-DD."),
    travelEndDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "Travel end date must be YYYY-MM-DD."),
    travellers: z.coerce
      .number()
      .int("Number of travellers must be a whole number.")
      .min(1, "At least 1 traveller is required.")
      .max(500, "Maximum 500 travellers allowed."),
    agreedTotalAmount: z.coerce
      .number()
      .min(0, "Agreed total amount cannot be negative.")
      .max(100000000, "Agreed total amount is unusually high."),
    currency: z.string().trim().min(3).max(10).default("INR"),
    // Bookings always start pending by default until explicitly confirmed
    status: z.enum(BOOKING_STATUSES).default("pending"),
    notes: z
      .string()
      .trim()
      .max(4000)
      .nullable()
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null)),
  })
  .refine((data) => data.travelEndDate >= data.travelStartDate, {
    message: "Travel end date cannot be before travel start date.",
    path: ["travelEndDate"],
  });

export const updateBookingBodySchema = z
  .object({
    travelStartDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "Travel start date must be YYYY-MM-DD.")
      .optional(),
    travelEndDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "Travel end date must be YYYY-MM-DD.")
      .optional(),
    travellers: z.coerce.number().int().min(1).max(500).optional(),
    agreedTotalAmount: z.coerce.number().min(0).max(100000000).optional(),
    currency: z.string().trim().min(3).max(10).optional(),
    status: z.enum(BOOKING_STATUSES).optional(),
    notes: z
      .string()
      .trim()
      .max(4000)
      .nullable()
      .optional()
      .transform((val) => {
        if (val === undefined) return undefined;
        return val && val.length > 0 ? val : null;
      }),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one booking field must be provided for update.",
  });

export const updateBookingStatusBodySchema = z.object({
  status: z.enum(BOOKING_STATUSES),
});

export const createBookingPaymentBodySchema = z.object({
  amount: z.coerce
    .number()
    .positive("Payment amount must be greater than 0.")
    .max(100000000, "Payment amount exceeds allowed maximum."),
  paymentMethod: z.enum(PAYMENT_METHODS),
  paymentStatus: z.enum(PAYMENT_STATUSES).default("paid"),
  transactionReference: z
    .string()
    .trim()
    .max(120)
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  paidAt: z
    .string()
    .trim()
    .refine(
      (val) => !Number.isNaN(Date.parse(val)),
      "Paid date must be a valid ISO date or datetime."
    )
    .nullable()
    .optional(),
});

export type ListAdminBookingsQuery = z.infer<
  typeof listAdminBookingsQuerySchema
>;
export type CreateBookingBody = z.infer<typeof createBookingBodySchema>;
export type UpdateBookingBody = z.infer<typeof updateBookingBodySchema>;
export type UpdateBookingStatusBody = z.infer<
  typeof updateBookingStatusBodySchema
>;
export type CreateBookingPaymentBody = z.infer<
  typeof createBookingPaymentBodySchema
>;
