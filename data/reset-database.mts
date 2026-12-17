import { existsSync } from "node:fs";
import { sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createConnection, type RowDataPacket } from "mysql2/promise";

async function resetDatabase() {
  if (existsSync(".env")) {
    process.loadEnvFile(".env");
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl || !URL.canParse(databaseUrl)) {
    throw new Error("Atur DATABASE_URL di .env sebelum menjalankan reset.");
  }

  const serverUrl = new URL(databaseUrl);
  const databaseName = serverUrl.pathname.slice(1);
  const localHosts = ["localhost", "127.0.0.1", "[::1]"];
  const allowedOptions = ["ssl", "serverPublicKey"];
  const isLocalDemo =
    process.env.NODE_ENV !== "production" &&
    serverUrl.protocol === "mysql:" &&
    localHosts.includes(serverUrl.hostname) &&
    /^wiseshop(?:_[a-z0-9]+)*$/.test(databaseName) &&
    databaseName.length <= 64 &&
    [...serverUrl.searchParams.keys()].every((key) => allowedOptions.includes(key)) &&
    !serverUrl.hash;

  if (!isLocalDemo || process.argv[2] !== "--confirm" || process.argv[3] !== databaseName) {
    throw new Error(
      "Reset menghapus data MySQL lokal. Gunakan npm run db:reset -- --confirm <nama_database_wiseshop>.",
    );
  }

  const migrations = { migrationsFolder: "./drizzle" };
  if (readMigrationFiles(migrations).length === 0) {
    throw new Error("Migrasi Drizzle belum tersedia.");
  }

  serverUrl.pathname = "/";
  const connection = await createConnection(serverUrl.href);

  try {
    const database = drizzle(connection);
    const lockName = `reset:${databaseName}`;
    const [[lock]] = await connection.execute<(RowDataPacket & { acquired: number | null })[]>(
      "select get_lock(?, 0) as acquired",
      [lockName],
    );

    if (lock?.acquired !== 1) {
      throw new Error("Reset untuk basis data ini sedang berjalan.");
    }

    const name = sql.identifier(databaseName);
    await database.execute(sql`drop database if exists ${name}`);
    await database.execute(sql`create database ${name} character set utf8mb4`);
    await database.execute(sql`use ${name}`);
    await migrate(database, migrations);
    process.stdout.write(`Migrasi selesai untuk ${databaseName}.\n`);
  } finally {
    await connection.end();
  }
}

resetDatabase().catch((error: unknown) => {
  const failure = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  process.stderr.write(`${failure instanceof Error ? failure.message : String(failure)}\n`);
  process.exitCode = 1;
});
