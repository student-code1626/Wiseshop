import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for database access.");
}

const runtime = globalThis as typeof globalThis & { wiseShopPool?: Pool };
const pool = runtime.wiseShopPool ?? createPool(databaseUrl);

if (process.env.NODE_ENV !== "production") {
  runtime.wiseShopPool = pool;
}

export const db = drizzle(pool, { schema, mode: "default" });
