import { drizzle } from "drizzle-orm/mysql2";
import { createConnection } from "mysql2/promise";
import { loadDemoProducts } from "./demo-catalog.ts";
import { getDemoDatabaseUrl, lockDemoDatabase } from "./demo-database.ts";
import { seedDemo } from "./seed.ts";
import { seedDemoReviews } from "./seed-demo-reviews.ts";

async function main() {
  const { url, name } = getDemoDatabaseUrl();
  const reviewsOnly = process.argv.includes("--reviews-only");
  const catalog = reviewsOnly ? null : await loadDemoProducts();
  const connection = await createConnection(url.href);

  try {
    await lockDemoDatabase(connection, name);
    if (!catalog) {
      const count = await drizzle(connection).transaction(seedDemoReviews);
      process.stdout.write(`${count} ulasan demo disinkronkan untuk ${name}.\n`);
      return;
    }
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
