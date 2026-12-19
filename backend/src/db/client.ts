import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { env } from "../env";

export const sql = neon(env.DATABASE_URL);
export const db = drizzle(sql);
export type DB = typeof db;
