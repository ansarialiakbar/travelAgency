import { z } from "zod";

export const TEAM_ROLES = ["owner", "staff"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const createTeamUserBodySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128),
  role: z.enum(TEAM_ROLES).default("staff"),
  isActive: z.boolean().default(true),
});

export const updateTeamUserBodySchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    role: z.enum(TEAM_ROLES).optional(),
    isActive: z.boolean().optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long")
      .max(128)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one user field to update",
  });

export type CreateTeamUserBody = z.infer<typeof createTeamUserBodySchema>;
export type UpdateTeamUserBody = z.infer<typeof updateTeamUserBodySchema>;
