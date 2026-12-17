import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import type { Connection, RowDataPacket } from "mysql2/promise";

export function getDemoDatabaseUrl() {
  if (existsSync(".env")) {
    process.loadEnvFile(".env");
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl || !URL.canParse(databaseUrl)) {
    throw new Error("Atur DATABASE_URL di .env sebelum menjalankan seed atau reset.");
  }

  const url = new URL(databaseUrl);
  const name = url.pathname.slice(1);
  const localHosts = ["localhost", "127.0.0.1", "[::1]"];
  const allowedOptions = ["ssl", "serverPublicKey"];
  if (
    process.env.NODE_ENV === "production" || url.protocol !== "mysql:" ||
    !localHosts.includes(url.hostname) || !/^wiseshop(?:_[a-z0-9]+)*$/.test(name) ||
    name.length > 64 || [...url.searchParams.keys()].some((key) => !allowedOptions.includes(key)) ||
    url.hash
  ) {
    throw new Error("Seed dan reset memerlukan database demo MySQL lokal bernama wiseshop atau wiseshop_<nama>.");
  }

  return { url, name };
}

export async function lockDemoDatabase(connection: Connection, name: string) {
  const hash = createHash("sha256").update(name).digest("hex").slice(0, 48);
  const [[lock]] = await connection.execute<(RowDataPacket & { acquired: number | null })[]>(
    "select get_lock(?, 10) as acquired",
    [`wiseshop-demo:${hash}`],
  );

  if (lock?.acquired !== 1) {
    throw new Error("Seed atau reset untuk database ini sedang berjalan.");
  }
}
