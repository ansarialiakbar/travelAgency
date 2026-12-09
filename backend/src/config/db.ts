import knex from "knex";
import { Pool } from "pg";
import { env } from "./env";
import knexConfig from "../db/knexfile";

const config = knexConfig[env.NODE_ENV] ?? knexConfig.development;

export const db = knex(config);

export const pgPool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
});

export async function testDatabaseConnection(): Promise<void> {
  await db.raw("SELECT 1");
}

export async function closeDatabaseConnection(): Promise<void> {
  await Promise.all([db.destroy(), pgPool.end()]);
}
