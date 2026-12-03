/**
 * Small in-memory limiter for admin login attempts (slows down password guessing).
 * - There is one admin, so the limit is GLOBAL (key "admin-login"), not per IP: X-Forwarded-For is set by
 *   the client and can't be trusted without a known reverse proxy (security review finding).
 *   Trade-off: someone guessing wrong 5 times also locks the real admin out for 15 minutes.
 * - Single-process only: a multi-server deployment would need a shared store such as Redis.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

const failures = new Map<string, { count: number; resetAt: number }>();

export function isLoginBlocked(key: string, now = Date.now()): boolean {
  const entry = failures.get(key);
  if (!entry || entry.resetAt <= now) return false;
  return entry.count >= MAX_FAILURES;
}

export function recordLoginFailure(key: string, now = Date.now()): void {
  // Drop expired entries so the map can't grow forever.
  for (const [entryKey, entry] of failures) if (entry.resetAt <= now) failures.delete(entryKey);
  const entry = failures.get(key);
  if (!entry || entry.resetAt <= now) failures.set(key, { count: 1, resetAt: now + WINDOW_MS });
  else entry.count += 1;
}

export function clearLoginFailures(key: string): void {
  failures.delete(key);
}
