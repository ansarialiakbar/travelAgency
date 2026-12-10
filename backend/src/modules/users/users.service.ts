import argon2 from "argon2";
import { db, withTransaction } from "../../config/db";
import { isOwnerRole } from "../../middleware/auth.middleware";
import { AppError } from "../../middleware/error.middleware";
import type { CreateTeamUserBody, UpdateTeamUserBody } from "./users.schema";

export interface TeamUserDto {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function mapTeamUserRow(row: Record<string, unknown>): TeamUserDto {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at as Date,
    updatedAt: row.updated_at as Date,
  };
}

export async function listTeamUsers(): Promise<TeamUserDto[]> {
  const rows = await db("users")
    .select("id", "name", "email", "role", "is_active", "created_at", "updated_at")
    .orderBy("created_at", "asc");

  return rows.map(mapTeamUserRow);
}

export async function createTeamUser(
  input: CreateTeamUserBody
): Promise<TeamUserDto> {
  const existing = await db("users")
    .where({ email: input.email.toLowerCase() })
    .first("id");

  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const passwordHash = await argon2.hash(input.password, {
    type: argon2.argon2id,
  });

  const [created] = await db("users")
    .insert({
      name: input.name,
      email: input.email.toLowerCase(),
      password_hash: passwordHash,
      role: input.role,
      is_active: input.isActive,
    })
    .returning([
      "id",
      "name",
      "email",
      "role",
      "is_active",
      "created_at",
      "updated_at",
    ]);

  return mapTeamUserRow(created);
}

export async function updateTeamUser(
  targetUserId: string,
  actorUserId: string,
  input: UpdateTeamUserBody
): Promise<TeamUserDto> {
  return withTransaction(async (trx) => {
    const existing = await trx("users")
      .where({ id: targetUserId })
      .forUpdate()
      .first("id", "name", "email", "role", "is_active");

    if (!existing) {
      throw new AppError("Team user not found", 404);
    }

    if (targetUserId === actorUserId) {
      if (input.isActive === false) {
        throw new AppError("You cannot deactivate your own active owner account.", 400);
      }
      if (input.role && !isOwnerRole(input.role)) {
        throw new AppError("You cannot demote your own owner role.", 400);
      }
    }

    // Ensure at least one active owner always remains
    const demotingOwner =
      isOwnerRole(String(existing.role)) &&
      ((input.role && !isOwnerRole(input.role)) || input.isActive === false);

    if (demotingOwner) {
      const otherActiveOwner = await trx("users")
        .whereIn("role", ["owner", "admin"])
        .andWhere({ is_active: true })
        .whereNot({ id: targetUserId })
        .first("id");
      if (!otherActiveOwner) {
        throw new AppError(
          "At least one active Owner account must remain in the system.",
          400
        );
      }
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date(),
    };
    if (input.name !== undefined) updates.name = input.name;
    if (input.role !== undefined) updates.role = input.role;
    if (input.isActive !== undefined) updates.is_active = input.isActive;
    if (input.password !== undefined) {
      updates.password_hash = await argon2.hash(input.password, {
        type: argon2.argon2id,
      });
    }

    const [updated] = await trx("users")
      .where({ id: targetUserId })
      .update(updates)
      .returning([
        "id",
        "name",
        "email",
        "role",
        "is_active",
        "created_at",
        "updated_at",
      ]);

    // Revoke active sessions immediately if user is deactivated or role changed
    if (input.isActive === false || input.role !== undefined || input.password !== undefined) {
      await trx("sessions")
        .whereRaw("sess->>'userId' = ?", [targetUserId])
        .del();
    }

    return mapTeamUserRow(updated);
  });
}
