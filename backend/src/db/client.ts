import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "../env";
import { logger } from "../lib/logger";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  // Neon can take a few seconds to wake after being idle
  connectionTimeoutMillis: 20_000,
});

// Neon closes idle connections; without this handler that would crash the process.
pool.on("error", (err) => {
  logger.error("Unexpected database pool error", err);
});

export const db = drizzle({ client: pool });
export type DB = typeof db;
