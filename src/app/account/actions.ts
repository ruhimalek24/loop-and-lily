"use server";
/*
 * Customer account SERVER ACTIONS: register, log in, log out.
 * They only ever set / delete the CUSTOMER cookie (ll_customer). Nothing here can create an admin session.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from "@/server/auth/rate-limit";
import { authenticateCustomer, registerCustomer } from "@/server/customers/service";
import { CUSTOMER_COOKIE, createCustomerToken, customerCookieOptions, readCustomerSecret, safeNextPath } from "@/server/customers/session";

export interface AccountFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  values?: { name?: string; email?: string };
}

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

async function startSession(customerId: string, secret: string) {
  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_COOKIE, createCustomerToken(customerId, secret), customerCookieOptions);
}

export async function registerAction(_previous: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const secret = readCustomerSecret();
  if (!secret) return { error: "Customer accounts are not configured (CUSTOMER_SESSION_SECRET in .env)." };

  const values = { name: text(formData, "name"), email: text(formData, "email") };
  const result = await registerCustomer({ ...values, password: text(formData, "password") });
  if (!result.ok) return { error: "Please fix the highlighted fields.", fieldErrors: result.fieldErrors, values };

  await startSession(result.customer.id, secret);
  redirect(safeNextPath(formData.get("next")));
}

export async function customerLoginAction(_previous: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const secret = readCustomerSecret();
  if (!secret) return { error: "Customer accounts are not configured (CUSTOMER_SESSION_SECRET in .env)." };

  const email = text(formData, "email").trim().toLowerCase();
  // Limit per account (not per IP: X-Forwarded-For can be faked). Counted before the check (no race).
  const key = `customer-login:${email}`;
  if (isLoginBlocked(key)) return { error: "Too many failed attempts for this account. Try again in 15 minutes.", values: { email } };
  recordLoginFailure(key);

  const customer = await authenticateCustomer({ email, password: text(formData, "password") });
  if (!customer) return { error: "Wrong email or password.", values: { email } };

  clearLoginFailures(key);
  await startSession(customer.id, secret);
  redirect(safeNextPath(formData.get("next")));
}

export async function customerLogoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(CUSTOMER_COOKIE);
  redirect("/");
}
