import knex, { type Knex } from "knex";
import { Pool } from "pg";
import { env } from "./env";
import knexConfig, { resolvePostgresSslConfig } from "../db/knexfile";

const config = knexConfig[env.NODE_ENV] ?? knexConfig.development;
const sslConfig = resolvePostgresSslConfig();

export const db = knex(config);

export const pgPool = new Pool({
  connectionString: env.DATABASE_URL,
  ...(sslConfig ? { ssl: sslConfig } : {}),
  max: 10,
});

export async function withTransaction<T>(
  callback: (trx: Knex.Transaction) => Promise<T>
): Promise<T> {
  return db.transaction(callback);
}

export async function testDatabaseConnection(): Promise<void> {
  await db.raw("SELECT 1");
}

export async function closeDatabaseConnection(): Promise<void> {
  await Promise.all([db.destroy(), pgPool.end()]);
}
