/**
 * npm run db:seed       → seeds day15_loop_lily
 * npm run db:seed:test  → seeds day15_loop_lily_test
 * Create-only (see seed-lib.ts). The database name is checked before connecting.
 */
import { config } from "dotenv";
import { createPrismaClient } from "../src/server/prisma-factory";
import { seedCatalog } from "./seed-lib";

config({ quiet: true });

async function main() {
  const target = process.argv.includes("--test") ? "test" : "main";
  const prisma = createPrismaClient(target === "test" ? process.env.DATABASE_URL_TEST : process.env.DATABASE_URL, target);
  try {
    const result = await seedCatalog(prisma);
    console.log(
      `[seed:${target}] created ${result.categoriesCreated} categories and ${result.productsCreated} products ` +
        `(now ${result.totals.categories} categories, ${result.totals.products} products)`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
