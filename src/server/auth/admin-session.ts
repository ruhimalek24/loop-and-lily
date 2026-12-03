/**
 * Lightweight admin protection (Day 15 decision): there is no users table and no public sign-up.
 * - ADMIN_PASSWORD in .env is the single admin password.
 * - After a correct password, the server sets an httpOnly cookie holding `<expiry>.<signature>`.
 *   The signature is an HMAC-SHA256 of the expiry made with ADMIN_SESSION_SECRET, so the cookie
 *   can't be forged or extended without knowing the secret.
 * Uses only Node's built-in crypto (no extra dependency). Works in Proxy, which runs on Node.js.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "ll_admin";
export const ADMIN_SESSION_SECONDS = 8 * 60 * 60; // 8 hours
const TOKEN_CONTEXT = "loop-and-lily:admin:v1";

const PLACEHOLDER = /change[_-]?me|replace[_-]?with|your[_-]?(admin|secret|password)/i;

export interface AdminConfig {
  password: string;
  secret: string;
}

/**
 * Reads the admin settings. Returns null (admin login disabled) when they are missing, too short or
 * still the placeholder from .env.example. Never includes the values in any message.
 */
export function readAdminConfig(env: Record<string, string | undefined> = process.env): AdminConfig | null {
  const password = env.ADMIN_PASSWORD ?? "";
  const secret = env.ADMIN_SESSION_SECRET ?? "";
  if (password.length < 12 || secret.length < 32 || PLACEHOLDER.test(password) || PLACEHOLDER.test(secret)) return null;
  return { password, secret };
}

/**
 * The signature covers the expiry AND a hash of the current password, so changing ADMIN_PASSWORD (or the
 * secret) invalidates every existing session. Logout only deletes the browser's cookie (tokens are stateless).
 */
const sign = (expiresAt: number, config: AdminConfig): string => {
  const passwordHash = createHash("sha256").update(config.password).digest("base64url");
  return createHmac("sha256", config.secret).update(`${TOKEN_CONTEXT}.${passwordHash}.${expiresAt}`).digest("base64url");
};

/** Constant-time comparison of two strings (hashing first makes the lengths equal). */
function safeEqual(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export function createAdminToken(config: AdminConfig, now = Date.now()): string {
  const expiresAt = Math.floor(now / 1000) + ADMIN_SESSION_SECONDS;
  return `${expiresAt}.${sign(expiresAt, config)}`;
}

export function verifyAdminToken(token: string | undefined, config: AdminConfig, now = Date.now()): boolean {
  if (!token || token.length > 200) return false;
  const match = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return false;
  const expiresAt = Number(match[1]);
  const nowSeconds = Math.floor(now / 1000);
  // Expired, or further in the future than a real session can be → reject.
  if (expiresAt <= nowSeconds || expiresAt > nowSeconds + ADMIN_SESSION_SECONDS) return false;
  return safeEqual(match[2], sign(expiresAt, config));
}

export function checkAdminPassword(input: unknown, config: AdminConfig): boolean {
  if (typeof input !== "string" || input.length === 0 || input.length > 200) return false;
  return safeEqual(input, config.password);
}

/** Convenience for Proxy / Route Handlers: is this cookie value a valid admin session right now? */
export function isValidAdminCookie(value: string | undefined): boolean {
  const config = readAdminConfig();
  return config !== null && verifyAdminToken(value, config);
}

export const adminCookieOptions = {
  httpOnly: true, // JavaScript in the page can't read it
  sameSite: "strict", // never sent with requests started by other sites (CSRF protection)
  secure: process.env.NODE_ENV === "production", // HTTPS-only in production
  path: "/",
  maxAge: ADMIN_SESSION_SECONDS,
} as const;
