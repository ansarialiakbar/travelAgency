import { z } from "zod";

export const loginBodySchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordBodySchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters long")
      .max(128, "New password must not exceed 128 characters"),
    confirmNewPassword: z.string().optional(),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from your current password",
    path: ["newPassword"],
  })
  .refine(
    (data) =>
      data.confirmNewPassword === undefined ||
      data.confirmNewPassword === data.newPassword,
    {
      message: "New password and confirmation do not match",
      path: ["confirmNewPassword"],
    }
  );

export type LoginBody = z.infer<typeof loginBodySchema>;
export type ChangePasswordBody = z.infer<typeof changePasswordBodySchema>;
