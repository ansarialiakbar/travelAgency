import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const getAnalyticsQuerySchema = z.object({
  dateFrom: z
    .string()
    .trim()
    .regex(isoDateRegex, "dateFrom must be YYYY-MM-DD")
    .optional(),
  dateTo: z
    .string()
    .trim()
    .regex(isoDateRegex, "dateTo must be YYYY-MM-DD")
    .optional(),
  months: z.coerce.number().int().min(1).max(24).default(6),
});

export type GetAnalyticsQuery = z.infer<typeof getAnalyticsQuerySchema>;
