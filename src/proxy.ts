/**
 * PROXY (called "middleware" before Next.js 16): runs before /admin pages are rendered.
 * Without a valid admin cookie, every /admin page except the login page redirects to /admin/login.
 *
 * Why Proxy and not only a check inside the page? With Cache Components a page starts streaming with
 * status 200 before its own checks run (see the `unauthorized()` docs), so Proxy is the reliable place
 * to stop the request early. Pages and Server Actions still re-check (src/server/auth/admin.ts).
 */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, isValidAdminCookie } from "@/server/auth/admin-session";

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") return NextResponse.next();
  if (isValidAdminCookie(request.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();
  // Page visits are sent to the login form; any other method (e.g. a Server Action POST) gets a plain 401.
  if (request.method === "GET" || request.method === "HEAD") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return new NextResponse("Admin login required.", { status: 401 });
}

export const config = {
  matcher: ["/admin/:path*"],
};
