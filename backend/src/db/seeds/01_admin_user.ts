import argon2 from "argon2";
import type { Knex } from "knex";
import { env } from "../../config/env";

export async function seed(knex: Knex): Promise<void> {
  const existing = await knex("users")
    .where({ email: env.SEED_ADMIN_EMAIL })
    .first("id");

  if (existing) {
    return;
  }

  const passwordHash = await argon2.hash(env.SEED_ADMIN_PASSWORD, {
    type: argon2.argon2id,
  });

  await knex("users").insert({
    name: "ExploreWorld Admin",
    email: env.SEED_ADMIN_EMAIL,
    password_hash: passwordHash,
    role: "admin",
    is_active: true,
  });
}
