import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, isValidAdminCookie } from "@/server/auth/admin-session";
import { ProductServiceError } from "@/server/products/errors";

export const jsonError = (status: number, error: string, fieldErrors?: Record<string, string[]>) =>
  NextResponse.json({ error, ...(fieldErrors && Object.keys(fieldErrors).length > 0 && { fieldErrors }) }, { status });

/**
 * Access check for API mutations (POST / PUT / DELETE), same idea as Day 14:
 * - 401 Unauthorized → no valid admin cookie ("who are you?")
 * - 403 Forbidden    → valid cookie, but the request came from another website (Origin ≠ Host)
 * Server Actions get the Origin check from Next.js automatically; Route Handlers must do it themselves.
 * Returns a response to send back, or null when the request may continue.
 */
export function checkAdminRequest(request: NextRequest): NextResponse | null {
  if (!isValidAdminCookie(request.cookies.get(ADMIN_COOKIE)?.value)) {
    return jsonError(401, "Admin login required.");
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin !== null) {
    let originHost: string | null = null;
    try {
      originHost = new URL(origin).host;
    } catch {
      /* "null" or garbage → treated as cross-site */
    }
    if (!host || originHost !== host) return jsonError(403, "Cross-site request blocked.");
  }
  return null;
}

/** Reads a JSON body; returns a 400/415 response instead of throwing on bad input. */
export async function readJsonBody(request: NextRequest): Promise<{ body: unknown } | { response: NextResponse }> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return { response: jsonError(415, "Send the body as application/json.") };
  }
  const text = await request.text();
  if (text.length > 20_000) return { response: jsonError(413, "Request body is too large.") };
  try {
    return { body: JSON.parse(text) };
  } catch {
    return { response: jsonError(400, "Body is not valid JSON.") };
  }
}

/** Expected service errors keep their status; anything else becomes a generic 500 (details only in the server log). */
export function handleServiceError(error: unknown): NextResponse {
  if (error instanceof ProductServiceError) return jsonError(error.status, error.message, error.fieldErrors);
  console.error("[api] unexpected error:", error instanceof Error ? error.name : "unknown");
  return jsonError(500, "Something went wrong.");
}
