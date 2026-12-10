import path from "path";
import type { Knex } from "knex";
import { env } from "../config/env";

const migrationsDir = path.resolve(__dirname, "migrations");
const seedsDir = path.resolve(__dirname, "seeds");
const runtimeExtension = path.extname(__filename) === ".ts" ? "ts" : "js";

export function resolvePostgresSslConfig():
  | false
  | { rejectUnauthorized: boolean } {
  if (env.DATABASE_SSL === "false") {
    return false;
  }
  if (env.DATABASE_SSL === "true") {
    return { rejectUnauthorized: false };
  }
  const requiresSslFromUrl =
    env.DATABASE_URL.includes("sslmode=require") ||
    env.DATABASE_URL.includes("ssl=true");
  if (env.NODE_ENV === "production" || requiresSslFromUrl) {
    return { rejectUnauthorized: false };
  }
  return false;
}

const sslConfig = resolvePostgresSslConfig();

const baseConfig: Knex.Config = {
  client: "pg",
  connection: sslConfig
    ? { connectionString: env.DATABASE_URL, ssl: sslConfig }
    : env.DATABASE_URL,
  pool: {
    min: 2,
    max: 10,
  },
  migrations: {
    directory: migrationsDir,
    tableName: "knex_migrations",
    extension: runtimeExtension,
    loadExtensions: [`.${runtimeExtension}`],
  },
  seeds: {
    directory: seedsDir,
    extension: runtimeExtension,
    loadExtensions: [`.${runtimeExtension}`],
  },
};

const knexConfig: Record<string, Knex.Config> = {
  development: baseConfig,
  test: baseConfig,
  production: baseConfig,
};

export default knexConfig;
