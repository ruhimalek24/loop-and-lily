import "server-only";
/** Customer accounts: register and log in. Password hashes never leave this file. */
import { z } from "zod";
import { loginSchema, registerSchema } from "@/lib/customer-schema";
import { prisma } from "@/server/db";
import { getDummyHash, hashPassword, verifyPassword } from "./password";

export interface PublicCustomer {
  id: string;
  email: string;
  name: string;
}

export type RegisterResult = { ok: true; customer: PublicCustomer } | { ok: false; fieldErrors: Record<string, string[]> };

const publicFields = { id: true, email: true, name: true } as const;

export async function registerCustomer(input: unknown): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };

  const { name, email, password } = parsed.data;
  try {
    const customer = await prisma.customer.create({ data: { name, email, passwordHash: await hashPassword(password) }, select: publicFields });
    return { ok: true, customer };
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return { ok: false, fieldErrors: { email: ["An account with this email already exists. Log in instead."] } };
    }
    throw error;
  }
}

/** The customer for a correct email + password, otherwise null (the same answer for both mistakes). */
export async function authenticateCustomer(input: unknown): Promise<PublicCustomer | null> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return null;
  const row = await prisma.customer.findUnique({ where: { email: parsed.data.email }, select: { ...publicFields, passwordHash: true } });
  // Always run one scrypt check, so an unknown email takes as long as a wrong password.
  const ok = await verifyPassword(parsed.data.password, row?.passwordHash ?? (await getDummyHash()));
  if (!row || !ok) return null;
  return { id: row.id, email: row.email, name: row.name };
}

export async function getCustomerById(id: string): Promise<PublicCustomer | null> {
  if (!/^[a-z0-9]{1,40}$/.test(id)) return null;
  return prisma.customer.findUnique({ where: { id }, select: publicFields });
}
