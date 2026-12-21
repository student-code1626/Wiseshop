import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";
import * as schema from "./schema";

const runtime = globalThis as typeof globalThis & { wiseShopPool?: Pool };
let database: ReturnType<typeof connect> | undefined;

function connect(databaseUrl: string) {
  const pool = runtime.wiseShopPool ?? createPool(databaseUrl);
  if (process.env.NODE_ENV !== "production") {
    runtime.wiseShopPool = pool;
  }
  return drizzle(pool, { schema, mode: "default" });
}

export function getDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for database access.");
  }
  return (database ??= connect(databaseUrl));
}
