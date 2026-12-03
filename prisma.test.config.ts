// Prisma CLI config for the TEST database only: `prisma migrate deploy --config prisma.test.config.ts`.
import { config } from "dotenv";
import { defineConfig } from "prisma/config";
import { assertDay15DatabaseUrl } from "./src/server/database-url";

config({ quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts --test" },
  datasource: { url: process.env.DATABASE_URL_TEST && assertDay15DatabaseUrl(process.env.DATABASE_URL_TEST, "test") },
});
