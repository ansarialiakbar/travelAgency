import "dotenv/config";
import { z } from "zod";

const DEV_SESSION_SECRET =
  "exploreworld-dev-only-session-secret-change-in-production-32chars";

const optionalNonEmptyString = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    FRONTEND_URL: z
      .string()
      .trim()
      .min(1)
      .default("http://localhost:3000")
      .refine(
        (val) =>
          val
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .every((origin) => z.string().url().safeParse(origin).success),
        "FRONTEND_URL must contain one or more valid URLs (comma-separated)"
      ),
    DATABASE_URL: z
      .string()
      .min(1, "DATABASE_URL is required")
      .refine(
        (val) =>
          val.startsWith("postgres://") || val.startsWith("postgresql://"),
        "DATABASE_URL must be a valid PostgreSQL connection string"
      ),
    DATABASE_SSL: z.enum(["auto", "true", "false"]).default("auto"),
    SESSION_SECRET: z.string().min(32).default(DEV_SESSION_SECRET),
    SEED_ADMIN_EMAIL: z
      .string()
      .email()
      .default("admin@exploreworld.example"),
    SEED_ADMIN_PASSWORD: z.string().min(8).default("ChangeMe123!"),
    CLOUDINARY_CLOUD_NAME: optionalNonEmptyString,
    CLOUDINARY_API_KEY: optionalNonEmptyString,
    CLOUDINARY_API_SECRET: optionalNonEmptyString,
    CLOUDINARY_FOLDER: z.string().trim().min(1).default("exploreworld-travels"),
    EMAIL_PROVIDER: z.enum(["console", "smtp"]).default("console"),
    EMAIL_FROM: z
      .string()
      .trim()
      .min(1)
      .default("ExploreWorld Travels <no-reply@exploreworld.example>"),
    AGENCY_NOTIFICATION_EMAIL: optionalNonEmptyString,
    SMTP_HOST: optionalNonEmptyString,
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_SECURE: z
      .enum(["true", "false"])
      .default("false")
      .transform((val) => val === "true"),
    SMTP_USER: optionalNonEmptyString,
    SMTP_PASS: optionalNonEmptyString,
  })
  .superRefine((data, ctx) => {
    if (
      data.NODE_ENV === "production" &&
      data.SESSION_SECRET === DEV_SESSION_SECRET
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SESSION_SECRET"],
        message: "SESSION_SECRET must be explicitly set in production",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment variables:",
    parsed.error.flatten().fieldErrors
  );
  process.exit(1);
}

export const env = parsed.data;
