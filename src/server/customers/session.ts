/**
 * Customer login cookie. Deliberately SEPARATE from the admin session (src/server/auth/admin-session.ts):
 * different cookie name, different secret (CUSTOMER_SESSION_SECRET) and a different signing context,
 * so a customer token can never pass as an admin token, and the other way round.
 * Token: "<customerId>.<expiry>.<HMAC-SHA256>". The customer is also re-read from the database on every
 * request (src/server/auth/customer.ts), so a deleted account stops working at once.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const CUSTOMER_COOKIE = "ll_customer";
export const CUSTOMER_SESSION_SECONDS = 7 * 24 * 60 * 60; // 7 days
const CONTEXT = "loop-and-lily:customer:v1";
const PLACEHOLDER = /change[_-]?me|replace[_-]?with|your[_-]?secret/i;

/** null (customer login disabled) when missing, short, a placeholder, or the same as the admin secret. */
export function readCustomerSecret(env: Record<string, string | undefined> = process.env): string | null {
  const secret = env.CUSTOMER_SESSION_SECRET ?? "";
  if (secret.length < 32 || PLACEHOLDER.test(secret)) return null;
  if (secret === env.ADMIN_SESSION_SECRET) return null; // one shared secret would blur the two trust levels
  return secret;
}

const sign = (customerId: string, expiresAt: number, secret: string): string =>
  createHmac("sha256", secret).update(`${CONTEXT}.${customerId}.${expiresAt}`).digest("base64url");

const safeEqual = (a: string, b: string): boolean =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function createCustomerToken(customerId: string, secret: string, now = Date.now()): string {
  const expiresAt = Math.floor(now / 1000) + CUSTOMER_SESSION_SECONDS;
  return `${customerId}.${expiresAt}.${sign(customerId, expiresAt, secret)}`;
}

/** Returns the customer id from a valid, unexpired token, otherwise null. */
export function verifyCustomerToken(token: string | undefined, secret: string, now = Date.now()): string | null {
  if (!token || token.length > 200) return null;
  const match = /^([a-z0-9]{1,40})\.(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return null;
  const [, customerId, expiry, signature] = match;
  const expiresAt = Number(expiry);
  const nowSeconds = Math.floor(now / 1000);
  if (expiresAt <= nowSeconds || expiresAt > nowSeconds + CUSTOMER_SESSION_SECONDS) return null;
  return safeEqual(signature, sign(customerId, expiresAt, secret)) ? customerId : null;
}

export const customerCookieOptions = {
  httpOnly: true,
  // "lax" (not "strict" like the admin cookie): customers stay logged in when they arrive from a link.
  // Placing an order is a Server Action, which Next.js protects with its Origin check.
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: CUSTOMER_SESSION_SECONDS,
} as const;

/**
 * Where to go after logging in. Only a few paths inside this site are allowed ("/checkout",
 * "/account/orders/..."), never "https://evil.example" or "//evil.example" (open-redirect protection).
 */
export function safeNextPath(value: unknown, fallback = "/account/orders"): string {
  if (typeof value !== "string" || value.length > 200) return fallback;
  return /^\/(checkout|account\/orders)(\/[A-Za-z0-9_-]+)?$/.test(value) ? value : fallback;
}
