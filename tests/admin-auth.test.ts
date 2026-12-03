import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy, config as proxyConfig } from "@/proxy";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  checkAdminPassword,
  createAdminToken,
  readAdminConfig,
  verifyAdminToken,
} from "@/server/auth/admin-session";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from "@/server/auth/rate-limit";
import { checkAdminRequest, readJsonBody } from "@/server/http";

const secret = randomBytes(48).toString("base64url");
const password = randomBytes(16).toString("base64url");
const admin = { password, secret };
const otherSecret = { password, secret: randomBytes(48).toString("base64url") };

describe("readAdminConfig", () => {
  it("accepts strong values", () => {
    expect(readAdminConfig({ ADMIN_PASSWORD: password, ADMIN_SESSION_SECRET: secret })).toEqual(admin);
  });

  it.each([
    ["missing", {}],
    ["short password", { ADMIN_PASSWORD: "short", ADMIN_SESSION_SECRET: secret }],
    ["short secret", { ADMIN_PASSWORD: password, ADMIN_SESSION_SECRET: "tiny" }],
    ["placeholders from .env.example", { ADMIN_PASSWORD: "CHANGE_ME_ADMIN_PASSWORD", ADMIN_SESSION_SECRET: "REPLACE_WITH_A_LONG_RANDOM_SECRET_xxxxxxxx" }],
  ])("disables admin login when %s", (_label, env) => {
    expect(readAdminConfig(env)).toBeNull();
  });
});

describe("admin token", () => {
  const now = Date.UTC(2026, 11, 3, 10, 0, 0);
  const session = ADMIN_SESSION_SECONDS * 1000;

  it("is valid until one second before expiry, invalid at expiry", () => {
    const token = createAdminToken(admin, now);
    expect(verifyAdminToken(token, admin, now)).toBe(true);
    expect(verifyAdminToken(token, admin, now + session - 1000)).toBe(true);
    expect(verifyAdminToken(token, admin, now + session)).toBe(false);
  });

  it("rejects a correctly signed token that expires too far in the future", () => {
    expect(verifyAdminToken(createAdminToken(admin, now + 2 * session), admin, now)).toBe(false);
  });

  it("rejects a well-formed token signed with another secret", () => {
    expect(verifyAdminToken(createAdminToken(otherSecret, now), admin, now)).toBe(false);
    expect(verifyAdminToken(`${Math.floor(now / 1000) + 60}.${"A".repeat(43)}`, admin, now)).toBe(false);
  });

  it("is invalidated when ADMIN_PASSWORD changes", () => {
    const token = createAdminToken(admin, now);
    expect(verifyAdminToken(token, { password: `${password}-changed`, secret }, now)).toBe(false);
  });

  it("rejects a token whose expiry was edited (signature no longer matches)", () => {
    const [expiry, signature] = createAdminToken(admin, now).split(".");
    expect(verifyAdminToken(`${Number(expiry) + 60}.${signature}`, admin, now)).toBe(false);
  });

  it("rejects garbage", () => {
    for (const token of [undefined, "", "abc", "1.2.3", "x".repeat(500), "9999999999.AAAA"]) {
      expect(verifyAdminToken(token, admin, now)).toBe(false);
    }
  });
});

describe("checkAdminPassword", () => {
  it("only accepts the exact password", () => {
    expect(checkAdminPassword(password, admin)).toBe(true);
    expect(checkAdminPassword(password.toUpperCase(), admin)).toBe(false);
    expect(checkAdminPassword(`${password} `, admin)).toBe(false);
    expect(checkAdminPassword("", admin)).toBe(false);
    expect(checkAdminPassword(null, admin)).toBe(false);
  });
});

describe("login rate limit", () => {
  it("allows 4 failures, blocks at 5, and starts again after the window", () => {
    const key = `test-${Math.random()}`;
    const start = Date.now();
    for (let i = 0; i < 4; i++) recordLoginFailure(key, start);
    expect(isLoginBlocked(key, start)).toBe(false);
    recordLoginFailure(key, start);
    expect(isLoginBlocked(key, start)).toBe(true);
    const later = start + 15 * 60 * 1000 + 1;
    expect(isLoginBlocked(key, later)).toBe(false);
    recordLoginFailure(key, later);
    expect(isLoginBlocked(key, later)).toBe(false);
    clearLoginFailures(key);
  });
});

describe("with admin env configured", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_PASSWORD", password);
    vi.stubEnv("ADMIN_SESSION_SECRET", secret);
  });
  afterEach(() => vi.unstubAllEnvs());

  const forged = () => `${ADMIN_COOKIE}=${createAdminToken(otherSecret)}`;
  const valid = () => `${ADMIN_COOKIE}=${createAdminToken(admin)}`;

  describe("checkAdminRequest (API access: 401 vs 403)", () => {
    const request = (headers: Record<string, string>) =>
      new NextRequest("http://localhost:3000/api/products", { method: "POST", headers: { host: "localhost:3000", ...headers } });

    it("401 without a cookie or with a token signed by another secret", () => {
      expect(checkAdminRequest(request({}))?.status).toBe(401);
      expect(checkAdminRequest(request({ cookie: forged() }))?.status).toBe(401);
    });

    it("401 when admin env is missing, even with a previously valid cookie (fails closed)", () => {
      const cookie = valid();
      vi.stubEnv("ADMIN_SESSION_SECRET", "");
      expect(checkAdminRequest(request({ cookie }))?.status).toBe(401);
    });

    it("403 for a logged-in admin when the request comes from another site or port", () => {
      expect(checkAdminRequest(request({ cookie: valid(), origin: "https://evil.example" }))?.status).toBe(403);
      expect(checkAdminRequest(request({ cookie: valid(), origin: "null" }))?.status).toBe(403);
      expect(checkAdminRequest(request({ cookie: valid(), origin: "http://localhost:4000" }))?.status).toBe(403);
    });

    it("allows a logged-in admin from the same origin (or a non-browser client without Origin)", () => {
      expect(checkAdminRequest(request({ cookie: valid(), origin: "http://localhost:3000" }))).toBeNull();
      expect(checkAdminRequest(request({ cookie: valid() }))).toBeNull();
    });
  });

  describe("proxy (/admin pages)", () => {
    const visit = (path: string, init: { method?: string; cookie?: string } = {}) =>
      proxy(new NextRequest(`http://localhost:3000${path}`, { method: init.method ?? "GET", headers: init.cookie ? { cookie: init.cookie } : {} }));

    it("only matches /admin paths", () => {
      expect(proxyConfig.matcher).toEqual(["/admin/:path*"]);
    });

    it("redirects page visits without a valid cookie to /admin/login", () => {
      for (const cookie of [undefined, forged()]) {
        const response = visit("/admin/products", { cookie });
        expect(response.status).toBe(307);
        expect(response.headers.get("location")).toBe("http://localhost:3000/admin/login");
      }
    });

    it("answers 401 to other methods (e.g. a Server Action POST) without a cookie", () => {
      expect(visit("/admin/products", { method: "POST" }).status).toBe(401);
    });

    it("lets the login page and valid admins through", () => {
      expect(visit("/admin/login").headers.get("x-middleware-next")).toBe("1");
      expect(visit("/admin/products/new", { cookie: valid() }).headers.get("x-middleware-next")).toBe("1");
    });
  });
});

describe("readJsonBody", () => {
  const post = (body: string, contentType = "application/json") =>
    new NextRequest("http://localhost:3000/api/products", { method: "POST", headers: { "content-type": contentType }, body });

  it("accepts JSON content types with parameters / any case", async () => {
    expect(await readJsonBody(post("{}", "application/json; charset=utf-8"))).toEqual({ body: {} });
    expect(await readJsonBody(post("{}", "Application/JSON"))).toEqual({ body: {} });
  });

  it("413 for a body over 20 000 characters", async () => {
    const result = await readJsonBody(post(JSON.stringify({ x: "a".repeat(20_001) })));
    expect("response" in result && result.response.status).toBe(413);
  });
});
