import "server-only";
/**
 * Admin checks for Server Components and Server Actions (they read the cookie with `cookies()`).
 * Proxy already blocks /admin pages, but the Next.js docs warn that Proxy alone is not enough:
 * every Server Action and page re-checks here ("defence in depth").
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ADMIN_COOKIE, isValidAdminCookie } from "./admin-session";

export async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  // The expiry check reads the current time. connection() marks this as request-time work, so Next.js
  // never tries to prerender (and reuse) the result of an admin check.
  await connection();
  return isValidAdminCookie(cookieStore.get(ADMIN_COOKIE)?.value);
}

/** Use at the top of every admin page and admin Server Action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
