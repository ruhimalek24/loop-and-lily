import "server-only";
/**
 * Customer session helpers for Server Components and Server Actions.
 * Separate from src/server/auth/admin.ts: being a logged-in customer never grants admin access.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CUSTOMER_COOKIE, readCustomerSecret, safeNextPath, verifyCustomerToken } from "@/server/customers/session";
import { getCustomerById, type PublicCustomer } from "@/server/customers/service";

/** The logged-in customer (re-read from the database), or null. */
export async function getCurrentCustomer(): Promise<PublicCustomer | null> {
  const cookieStore = await cookies();
  await connection(); // request-time check (reads the clock): never prerendered
  const secret = readCustomerSecret();
  if (!secret) return null;
  const customerId = verifyCustomerToken(cookieStore.get(CUSTOMER_COOKIE)?.value, secret);
  return customerId ? getCustomerById(customerId) : null;
}

/** For customer-only pages and actions: not logged in → login page, then back to `returnTo`. */
export async function requireCustomer(returnTo: string): Promise<PublicCustomer> {
  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(safeNextPath(returnTo))}`);
  return customer;
}
