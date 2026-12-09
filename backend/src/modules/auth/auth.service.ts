import argon2 from "argon2";
import { db } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import type { AuthenticatedUser } from "../../types/express-session";

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  is_active: boolean;
  created_at: Date;
}

function toAuthenticatedUser(row: Omit<UserRow, "password_hash" | "is_active">): AuthenticatedUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

export async function verifyUserCredentials(
  email: string,
  password: string
): Promise<AuthenticatedUser> {
  const user = await db<UserRow>("users")
    .where({ email: email.toLowerCase() })
    .first(
      "id",
      "name",
      "email",
      "password_hash",
      "role",
      "is_active",
      "created_at"
    );

  if (!user || !user.is_active) {
    throw new AppError("Invalid email or password", 401);
  }

  const passwordMatches = await argon2.verify(user.password_hash, password);
  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  return toAuthenticatedUser(user);
}

export async function getActiveUserById(
  userId: string
): Promise<AuthenticatedUser | null> {
  const user = await db<UserRow>("users")
    .where({ id: userId, is_active: true })
    .first("id", "name", "email", "role", "created_at");

  return user ? toAuthenticatedUser(user) : null;
}
