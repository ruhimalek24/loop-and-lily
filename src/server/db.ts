import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { createPrismaClient } from "./prisma-factory";

/*
 * One shared Prisma client for the whole Next.js server.
 * In development, hot reloading re-runs this module; caching the client on globalThis stops every reload
 * from opening a new connection pool.
 * Under Vitest, DATABASE_URL is replaced with DATABASE_URL_TEST (see vitest.config.ts), so the guard
 * expects the test database there.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? createPrismaClient(process.env.DATABASE_URL, process.env.VITEST ? "test" : "main");

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
