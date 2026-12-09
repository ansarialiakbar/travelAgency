import knex from "knex";
import { env } from "./env";
import knexConfig from "../db/knexfile";

const config = knexConfig[env.NODE_ENV] ?? knexConfig.development;

export const db = knex(config);

export async function testDatabaseConnection(): Promise<void> {
  await db.raw("SELECT 1");
}

export async function closeDatabaseConnection(): Promise<void> {
  await db.destroy();
}
