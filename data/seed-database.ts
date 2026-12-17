import { createConnection } from "mysql2/promise";
import { loadDemoProducts } from "./demo-catalog.ts";
import { getDemoDatabaseUrl, lockDemoDatabase } from "./demo-database.ts";
import { seedDemo } from "./seed.ts";

async function main() {
  const { url, name } = getDemoDatabaseUrl();
  const catalog = await loadDemoProducts();
  const connection = await createConnection(url.href);

  try {
    await lockDemoDatabase(connection, name);
    await seedDemo(connection, catalog);
    process.stdout.write(`Seed selesai untuk ${name} (${catalog.length} produk demo).\n`);
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  const failure = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  process.stderr.write(`${failure instanceof Error ? failure.message : String(failure)}\n`);
  process.exitCode = 1;
});
