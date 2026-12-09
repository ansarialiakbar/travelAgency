import path from "path";
import type { Knex } from "knex";
import { env } from "../config/env";

const migrationsDir = path.resolve(__dirname, "migrations");
const seedsDir = path.resolve(__dirname, "seeds");

const baseConfig: Knex.Config = {
  client: "pg",
  connection: env.DATABASE_URL,
  pool: {
    min: 2,
    max: 10,
  },
  migrations: {
    directory: migrationsDir,
    tableName: "knex_migrations",
    extension: "ts",
  },
  seeds: {
    directory: seedsDir,
    extension: "ts",
  },
};

const knexConfig: Record<string, Knex.Config> = {
  development: baseConfig,
  test: baseConfig,
  production: baseConfig,
};

export default knexConfig;
