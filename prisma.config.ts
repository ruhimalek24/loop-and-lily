// Prisma CLI config for the main local database (day15_loop_lily).
// Tests use prisma.test.config.ts, which points at day15_loop_lily_test instead.
import { config } from "dotenv";
import { defineConfig } from "prisma/config";
import { assertDay15DatabaseUrl } from "./src/server/database-url";

config({ quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Checked only when set, so `prisma generate` (needs no database) also works before .env exists.
  datasource: { url: process.env.DATABASE_URL && assertDay15DatabaseUrl(process.env.DATABASE_URL, "main") },
});
