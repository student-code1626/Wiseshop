import { sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createConnection } from "mysql2/promise";
import { loadDemoProducts } from "./demo-catalog.ts";
import { getDemoDatabaseUrl, lockDemoDatabase } from "./demo-database.ts";
import { seedDemo } from "./seed.ts";

async function resetDatabase() {
  const { url: serverUrl, name: databaseName } = getDemoDatabaseUrl();
  if (process.argv[2] !== "--confirm" || process.argv[3] !== databaseName) {
    throw new Error(
      "Reset menghapus data MySQL lokal. Gunakan npm run db:reset -- --confirm <nama_database_wiseshop>.",
    );
  }

  const migrations = { migrationsFolder: "./drizzle" };
  if (readMigrationFiles(migrations).length === 0) {
    throw new Error("Migrasi Drizzle belum tersedia.");
  }
  const catalog = await loadDemoProducts();

  serverUrl.pathname = "/";
  const connection = await createConnection(serverUrl.href);

  try {
    const database = drizzle(connection);
    await lockDemoDatabase(connection, databaseName);

    const name = sql.identifier(databaseName);
    await database.execute(sql`drop database if exists ${name}`);
    await database.execute(sql`create database ${name} character set utf8mb4`);
    await database.execute(sql`use ${name}`);
    await migrate(database, migrations);
    await seedDemo(connection, catalog);
    process.stdout.write(`Migrasi dan seed selesai untuk ${databaseName} (${catalog.length} produk demo).\n`);
  } finally {
    await connection.end();
  }
}

resetDatabase().catch((error: unknown) => {
  const failure = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  process.stderr.write(`${failure instanceof Error ? failure.message : String(failure)}\n`);
  process.exitCode = 1;
});
