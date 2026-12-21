/* eslint-disable @typescript-eslint/no-explicit-any -- db is conditionally pg Pool (tests) or neon-http (Workers); a union type breaks transaction callbacks */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { Pool } from "pg";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { env } from "../env";

export const neonDb = drizzle(neon(env.DATABASE_URL));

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