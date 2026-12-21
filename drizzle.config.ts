import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  dialect: "mysql",
  schema: "./src/db/schema.ts",
  ...(databaseUrl && { dbCredentials: { url: databaseUrl } }),
});
