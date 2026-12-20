import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { Pool } from "pg";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { env } from "../env";

const pgPool = new Pool({ connectionString: env.DATABASE_URL });
export const pgDb = drizzlePg(pgPool);
export const neonDb = drizzle(neon(env.DATABASE_URL));

export const db: any = env.NODE_ENV === "test" ? pgDb : neonDb;

export type DB = any;