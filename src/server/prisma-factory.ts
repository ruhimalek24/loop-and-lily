import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { assertDay15DatabaseUrl, type DatabaseTarget } from "./database-url";

/**
 * Creates a Prisma client for one of the two Day 15 databases.
 * Every query Prisma sends is parameterized: values travel separately from the SQL text.
 * Used by the app (src/server/db.ts), the seed script and the tests.
 */
export function createPrismaClient(connectionString: string | undefined, target: DatabaseTarget): PrismaClient {
  const url = assertDay15DatabaseUrl(connectionString, target);
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}
