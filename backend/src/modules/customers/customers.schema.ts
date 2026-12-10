import { z } from "zod";
import { normalizeIndianMobile } from "../enquiries/enquiries.schema";

export const listCustomersQuerySchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateCustomerBodySchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z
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
      })
      .optional(),
    email: z
      .string()
      .trim()
      .max(255)
      .nullable()
      .optional()
      .transform((val) => {
        if (val === undefined) return undefined;
        return val && val.length > 0 ? val.toLowerCase() : null;
      })
      .refine(
        (val) =>
          val === undefined ||
          val === null ||
          z.string().email().safeParse(val).success,
        "Enter a valid email address."
      ),
    internalNotes: z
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
    message: "At least one field must be provided for update",
  });

export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
export type UpdateCustomerBody = z.infer<typeof updateCustomerBodySchema>;
