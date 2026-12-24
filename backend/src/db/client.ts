/* eslint-disable @typescript-eslint/no-explicit-any -- db is conditionally pg Pool (tests) or neon serverless Pool (Workers); a union type breaks transaction callbacks */
import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool } from "pg";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { env } from "../env";

// WebSocket-backed Neon driver: supports db.transaction()/FOR UPDATE, unlike neon-http.
// poolQueryViaFetch=true makes the pool use HTTP fetch instead of caching WebSockets,
// which is required on Cloudflare Workers (I/O can't cross request boundaries).
neonConfig.poolQueryViaFetch = true;
const neonPool = new NeonPool({ connectionString: env.DATABASE_URL });
export const neonDb = drizzle(neonPool);

let pgPool: Pool | null = null;
export const getPgPool = (): Pool => {
  if (!pgPool) {
    pgPool = new Pool({ connectionString: env.DATABASE_URL });
  }
  return pgPool;
};

// pg Pool is only created in the test environment; on Cloudflare Workers (production) it stays null.
export const pgDb = env.NODE_ENV === "test" ? drizzlePg(getPgPool()) : (null as any);
export const pool = env.NODE_ENV === "test" ? getPgPool() : (null as any);

export const db: any = env.NODE_ENV === "test" ? pgDb : neonDb;

export type DB = any;