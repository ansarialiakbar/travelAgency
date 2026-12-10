import { z } from "zod";

export const ENQUIRY_STATUSES = [
  "new",
  "contacted",
  "follow_up",
  "quoted",
  "converted",
  "cancelled",
  "closed",
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export function normalizeIndianMobile(rawValue: string): string | null {
  const cleaned = rawValue.replace(/[\s()-]/g, "");
  if (!cleaned) {
    return null;
  }

  let digits = cleaned;
  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function getTodayUtcIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

const optionalEmailSchema = z
  .string()
  .trim()
  .max(255, "Email must not exceed 255 characters.")
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val.toLowerCase() : null))
  .refine(
    (val) => val === null || z.string().email().safeParse(val).success,
    "Please enter a valid email address."
  );

export const createEnquiryBodySchema = z.object({
  packageId: z.string().uuid("Invalid package ID").nullable().optional(),
  destinationId: z.string().uuid("Invalid destination ID").nullable().optional(),
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(120),
  mobileNumber: z
    .string()
    .trim()
    .transform((val, ctx) => {
      const normalized = normalizeIndianMobile(val);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).",
        });
        return z.NEVER;
      }
      return normalized;
    }),
  email: optionalEmailSchema,
  destination: z
    .string()
    .trim()
    .min(2, "Please select or enter a destination.")
    .max(150),
  travelDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Preferred travel date must be YYYY-MM-DD.")
    .refine(
      (dateStr) => dateStr >= getTodayUtcIsoDate(),
      "Preferred travel date cannot be in the past."
    ),
  travellers: z.coerce
    .number()
    .int("Number of travellers must be a whole number.")
    .min(1, "At least 1 traveller is required.")
    .max(50, "Maximum 50 travellers allowed per enquiry."),
  message: z
    .string()
    .trim()
    .max(2000, "Message must not exceed 2000 characters.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  // Honeypot field for automated spam bots (must remain empty)
  website: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.trim().length === 0,
      "Unable to verify submission."
    ),
});

export const listAdminEnquiriesQuerySchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  dateFrom: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "dateFrom must be YYYY-MM-DD")
    .optional(),
  dateTo: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "dateTo must be YYYY-MM-DD")
    .optional(),
  assignedAdminId: z
    .union([z.string().uuid("Invalid admin ID"), z.literal("unassigned")])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateEnquiryBodySchema = z
  .object({
    status: z.enum(ENQUIRY_STATUSES).optional(),
    assignedAdminId: z.string().uuid("Invalid admin ID").nullable().optional(),
    adminNotes: z
      .string()
      .trim()
      .max(2000)
      .nullable()
      .optional()
      .transform((val) =>
        val !== undefined && val !== null && val.length === 0 ? null : val
      ),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message:
      "At least one field (status, assignedAdminId, or adminNotes) must be provided",
  });

export const createEnquiryNoteBodySchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Follow-up note cannot be empty.")
    .max(2000, "Follow-up note must not exceed 2000 characters."),
});

export type CreateEnquiryBody = z.infer<typeof createEnquiryBodySchema>;
export type ListAdminEnquiriesQuery = z.infer<
  typeof listAdminEnquiriesQuerySchema
>;
export type UpdateEnquiryBody = z.infer<typeof updateEnquiryBodySchema>;
export type CreateEnquiryNoteBody = z.infer<typeof createEnquiryNoteBodySchema>;
