/**
 * Customer Server Actions and checkout access. next/* and the customer / order services are mocked:
 * no database needed. Checks: login is required for checkout, the customer login only ever sets the
 * customer cookie, and a customer cookie never counts as admin access.
 */
import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined),
    set: (name: string, value: string) => cookieJar.set(name, value),
    delete: (name: string) => cookieJar.delete(name),
  }),
}));
vi.mock("next/server", async (importOriginal) => ({ ...(await importOriginal<object>()), connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("@/server/customers/service", () => ({ authenticateCustomer: vi.fn(), registerCustomer: vi.fn(), getCustomerById: vi.fn() }));
vi.mock("@/server/orders/service", async (importOriginal) => {
  const { OrderError } = await importOriginal<typeof import("@/server/orders/service")>();
  return { OrderError, placeOrder: vi.fn() };
});

const { customerLoginAction, customerLogoutAction, registerAction } = await import("@/app/account/actions");
const { placeOrderAction } = await import("@/app/checkout/actions");
const { requireCustomer } = await import("@/server/auth/customer");
const { isAdmin } = await import("@/server/auth/admin");
const customers = await import("@/server/customers/service");
const orders = await import("@/server/orders/service");
const { updateTag } = await import("next/cache");
const { ADMIN_COOKIE } = await import("@/server/auth/admin-session");
const { CUSTOMER_COOKIE, createCustomerToken } = await import("@/server/customers/session");

const secrets = {
  customer: randomBytes(48).toString("base64url"),
  admin: randomBytes(48).toString("base64url"),
  password: randomBytes(16).toString("base64url"),
};
const asha = { id: "casha001", email: "asha@example.test", name: "Asha" };
const form = (entries: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.append(key, value);
  return data;
};
const loggedIn = () => {
  cookieJar.set(CUSTOMER_COOKIE, createCustomerToken(asha.id, secrets.customer));
  vi.mocked(customers.getCustomerById).mockResolvedValue(asha);
};

beforeEach(() => {
  vi.stubEnv("CUSTOMER_SESSION_SECRET", secrets.customer);
  vi.stubEnv("ADMIN_SESSION_SECRET", secrets.admin);
  vi.stubEnv("ADMIN_PASSWORD", secrets.password);
  cookieJar.clear();
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllEnvs());

describe("checkout needs a customer login", () => {
  it("a guest visiting /checkout is sent to the login page and back to /checkout", async () => {
    await expect(requireCustomer("/checkout")).rejects.toThrow("REDIRECT:/account/login?next=%2Fcheckout");
  });

  it("placing an order as a guest is refused before touching the database", async () => {
    expect(await placeOrderAction([{ slug: "lily-market-tote", quantity: 1 }])).toEqual({ ok: false, error: "Please log in to place your order.", needsLogin: true });
    expect(orders.placeOrder).not.toHaveBeenCalled();
  });

  it("a customer whose account no longer exists is treated as a guest", async () => {
    loggedIn();
    vi.mocked(customers.getCustomerById).mockResolvedValue(null);
    expect(await placeOrderAction([{ slug: "x", quantity: 1 }])).toMatchObject({ needsLogin: true });
  });

  it("a logged-in customer places the order for their own id and the catalogue cache is refreshed", async () => {
    loggedIn();
    vi.mocked(orders.placeOrder).mockResolvedValue({ id: "corder01", status: "placed", total: 100, createdAt: "", items: [] });
    expect(await placeOrderAction([{ slug: "x", quantity: 2 }])).toEqual({ ok: true, orderId: "corder01" });
    expect(orders.placeOrder).toHaveBeenCalledWith(asha.id, [{ slug: "x", quantity: 2 }]);
    expect(updateTag).toHaveBeenCalledWith("products");
  });

  it("stock problems come back as a message, and nothing is refreshed", async () => {
    loggedIn();
    vi.mocked(orders.placeOrder).mockRejectedValue(new orders.OrderError(409, 'Not enough stock for "X".'));
    expect(await placeOrderAction([{ slug: "x", quantity: 2 }])).toEqual({ ok: false, error: 'Not enough stock for "X".' });
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe("customer login / registration", () => {
  it("a correct login sets ONLY the customer cookie and returns to the checkout", async () => {
    vi.mocked(customers.authenticateCustomer).mockResolvedValue(asha);
    await expect(customerLoginAction({}, form({ email: "Asha@Example.test", password: "whatever-123", next: "/checkout" }))).rejects.toThrow("REDIRECT:/checkout");
    expect(customers.authenticateCustomer).toHaveBeenCalledWith({ email: "asha@example.test", password: "whatever-123" });
    expect([...cookieJar.keys()]).toEqual([CUSTOMER_COOKIE]);
  });

  it("a logged-in customer is NOT an admin", async () => {
    loggedIn();
    expect(await isAdmin()).toBe(false);
    // Even a customer token copied into the admin cookie is refused.
    cookieJar.set(ADMIN_COOKIE, cookieJar.get(CUSTOMER_COOKIE)!);
    expect(await isAdmin()).toBe(false);
  });

  it("an outside ?next= address is ignored (no open redirect)", async () => {
    vi.mocked(customers.authenticateCustomer).mockResolvedValue(asha);
    await expect(customerLoginAction({}, form({ email: "a@b.co", password: "x", next: "https://evil.example" }))).rejects.toThrow("REDIRECT:/account/orders");
  });

  it("a wrong password sets no cookie, and the 6th attempt for an account is blocked", async () => {
    vi.mocked(customers.authenticateCustomer).mockResolvedValue(null);
    const attempt = () => customerLoginAction({}, form({ email: "victim@example.test", password: "guess" }));
    for (let i = 0; i < 5; i++) expect(await attempt()).toMatchObject({ error: "Wrong email or password." });
    expect(await attempt()).toMatchObject({ error: expect.stringContaining("Too many failed attempts") });
    expect(customers.authenticateCustomer).toHaveBeenCalledTimes(5);
    expect(cookieJar.size).toBe(0);
  });

  it("registration errors come back with the typed values (never the password)", async () => {
    vi.mocked(customers.registerCustomer).mockResolvedValue({ ok: false, fieldErrors: { email: ["An account with this email already exists. Log in instead."] } });
    const state = await registerAction({}, form({ name: "Asha", email: "asha@example.test", password: "long enough pw" }));
    expect(state).toMatchObject({ fieldErrors: { email: [expect.any(String)] }, values: { name: "Asha", email: "asha@example.test" } });
    expect(JSON.stringify(state)).not.toContain("long enough pw");
    expect(cookieJar.size).toBe(0);
  });

  it("successful registration logs the customer in", async () => {
    vi.mocked(customers.registerCustomer).mockResolvedValue({ ok: true, customer: asha });
    await expect(registerAction({}, form({ name: "Asha", email: "asha@example.test", password: "long enough pw", next: "/checkout" }))).rejects.toThrow("REDIRECT:/checkout");
    expect(cookieJar.has(CUSTOMER_COOKIE)).toBe(true);
    expect(cookieJar.has(ADMIN_COOKIE)).toBe(false);
  });

  it("without CUSTOMER_SESSION_SECRET customer login is disabled", async () => {
    vi.stubEnv("CUSTOMER_SESSION_SECRET", "");
    expect(await customerLoginAction({}, form({ email: "a@b.co", password: "x" }))).toMatchObject({ error: expect.stringContaining("not configured") });
    expect(customers.authenticateCustomer).not.toHaveBeenCalled();
  });

  it("logout removes the customer cookie", async () => {
    loggedIn();
    await expect(customerLogoutAction()).rejects.toThrow("REDIRECT:/");
    expect(cookieJar.has(CUSTOMER_COOKIE)).toBe(false);
  });
});
