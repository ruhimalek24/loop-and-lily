/**
 * Server Actions are public POST endpoints, so each one must check admin access itself.
 * next/headers, next/navigation, next/cache and the product service are mocked: no database needed.
 */
import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined),
    set: (name: string, value: string, options: unknown) => {
      cookieJar.set(name, value);
      setCookieOptions.push(options);
    },
    delete: (name: string) => cookieJar.delete(name),
  }),
}));
const setCookieOptions: unknown[] = [];
vi.mock("next/server", async (importOriginal) => ({ ...(await importOriginal<object>()), connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("@/server/products/service", async () => {
  const { ProductServiceError } = await import("@/server/products/errors");
  return { ProductServiceError, createProduct: vi.fn(), updateProduct: vi.fn(), deleteProduct: vi.fn() };
});

const { deleteProductAction, loginAction, saveProductAction } = await import("@/app/admin/actions");
const service = await import("@/server/products/service");
const { updateTag } = await import("next/cache");
const { ADMIN_COOKIE, createAdminToken } = await import("@/server/auth/admin-session");
const { ProductServiceError } = await import("@/server/products/errors");

const admin = { password: randomBytes(16).toString("base64url"), secret: randomBytes(48).toString("base64url") };
const form = (entries: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.append(key, value);
  return data;
};
const initial = { status: "idle" as const, attempt: 0 };

beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD", admin.password);
  vi.stubEnv("ADMIN_SESSION_SECRET", admin.secret);
  cookieJar.clear();
  setCookieOptions.length = 0;
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllEnvs());

describe("without an admin cookie", () => {
  it("save and delete redirect to the login page and never touch the service", async () => {
    await expect(saveProductAction(null, initial, form({ name: "X" }))).rejects.toThrow("REDIRECT:/admin/login");
    await expect(saveProductAction("p-001", initial, form({ name: "X" }))).rejects.toThrow("REDIRECT:/admin/login");
    await expect(deleteProductAction(form({ id: "p-001" }))).rejects.toThrow("REDIRECT:/admin/login");
    expect(service.createProduct).not.toHaveBeenCalled();
    expect(service.updateProduct).not.toHaveBeenCalled();
    expect(service.deleteProduct).not.toHaveBeenCalled();
  });
});

describe("as admin", () => {
  beforeEach(() => cookieJar.set(ADMIN_COOKIE, createAdminToken(admin)));

  it("a validation error returns the field errors and does not expire the cache", async () => {
    vi.mocked(service.createProduct).mockRejectedValue(new ProductServiceError(400, "Please fix", { price: ["Bad"] }));
    const state = await saveProductAction(null, initial, form({ name: "Bear", price: "-1" }));
    expect(state).toMatchObject({ status: "error", fieldErrors: { price: ["Bad"] }, attempt: 1, values: { name: "Bear", price: "-1" } });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("editing drops a submitted slug before calling updateProduct", async () => {
    vi.mocked(service.updateProduct).mockResolvedValue({ slug: "kept" } as never);
    await expect(saveProductAction("p-001", initial, form({ name: "Bear", slug: "hijack" }))).rejects.toThrow("REDIRECT:/admin/products?saved=kept");
    expect(vi.mocked(service.updateProduct).mock.calls[0][1]).not.toHaveProperty("slug");
    expect(updateTag).toHaveBeenCalledWith("products");
  });

  it("delete: success expires the cache, 404 redirects with ?missing=1, other errors are rethrown", async () => {
    vi.mocked(service.deleteProduct).mockResolvedValueOnce("gone-slug");
    await expect(deleteProductAction(form({ id: "p-001" }))).rejects.toThrow("REDIRECT:/admin/products?deleted=gone-slug");
    expect(updateTag).toHaveBeenCalledWith("products");

    vi.mocked(service.deleteProduct).mockRejectedValueOnce(new ProductServiceError(404, "Product not found."));
    await expect(deleteProductAction(form({ id: "p-404" }))).rejects.toThrow("REDIRECT:/admin/products?missing=1");

    vi.mocked(service.deleteProduct).mockRejectedValueOnce(new Error("db down"));
    await expect(deleteProductAction(form({ id: "p-500" }))).rejects.toThrow("db down");
  });
});

describe("loginAction", () => {
  it("wrong password → error; right password → httpOnly SameSite=Strict cookie and redirect", async () => {
    expect(await loginAction({}, form({ password: "wrong-password-123" }))).toEqual({ error: "Wrong password." });
    expect(cookieJar.has(ADMIN_COOKIE)).toBe(false);

    await expect(loginAction({}, form({ password: admin.password }))).rejects.toThrow("REDIRECT:/admin/products");
    expect(cookieJar.has(ADMIN_COOKIE)).toBe(true);
    expect(setCookieOptions[0]).toMatchObject({ httpOnly: true, sameSite: "strict", path: "/" });
  });

  it("after 5 failures even the right password is blocked", async () => {
    for (let i = 0; i < 5; i++) await loginAction({}, form({ password: `wrong-${i}-xxxxxxxx` }));
    expect(await loginAction({}, form({ password: admin.password }))).toEqual({ error: "Too many failed attempts. Try again in 15 minutes." });
    expect(cookieJar.has(ADMIN_COOKIE)).toBe(false);
  });

  it("is disabled when the admin env vars are missing", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    expect((await loginAction({}, form({ password: "anything" }))).error).toMatch(/not configured/);
  });
});
