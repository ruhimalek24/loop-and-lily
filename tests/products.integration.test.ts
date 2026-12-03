/**
 * Integration tests against the TEST database (day15_loop_lily_test) only.
 * - The connection guard refuses any other database (vitest.config.ts + src/server/db.ts).
 * - Every product created here has a slug starting with RUN_PREFIX. The final cleanup removes only
 *   those rows (WHERE slug LIKE 'vitest-<run>-%'), so the seeded catalogue is never touched.
 * Skipped (with a reason) when DATABASE_URL_TEST is not set.
 */
import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { validProductInput } from "./helpers/fixtures";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), updateTag: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));

const hasTestDatabase = Boolean(process.env.DATABASE_URL_TEST);
const RUN_PREFIX = `vitest-${Date.now().toString(36)}-`;
const slug = (name: string) => `${RUN_PREFIX}${name}`;

describe.skipIf(!hasTestDatabase)("products on the test database", async () => {
  const { prisma } = await import("@/server/db");
  const service = await import("@/server/products/service");
  const listRoute = await import("@/app/api/products/route");
  const itemRoute = await import("@/app/api/products/[id]/route");
  const { revalidateTag } = await import("next/cache");
  const { ADMIN_COOKIE, createAdminToken } = await import("@/server/auth/admin-session");

  const admin = { password: randomBytes(16).toString("base64url"), secret: randomBytes(48).toString("base64url") };
  const adminCookie = () => `${ADMIN_COOKIE}=${createAdminToken(admin)}`;

  const apiRequest = (path: string, init: { method?: string; body?: unknown; cookie?: string; origin?: string } = {}) =>
    new NextRequest(`http://localhost:3000${path}`, {
      method: init.method ?? "GET",
      headers: {
        host: "localhost:3000",
        ...(init.body !== undefined && { "content-type": "application/json" }),
        ...(init.cookie && { cookie: init.cookie }),
        ...(init.origin && { origin: init.origin }),
      },
      ...(init.body !== undefined && { body: JSON.stringify(init.body) }),
    });
  const context = (id: string) => ({ params: Promise.resolve({ id }) });

  beforeAll(async () => {
    vi.stubEnv("ADMIN_PASSWORD", admin.password);
    vi.stubEnv("ADMIN_SESSION_SECRET", admin.secret);
    // Safety check before any write: this must be the test database.
    const [{ db }] = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
    expect(db).toBe("day15_loop_lily_test");
    expect(await prisma.category.count()).toBeGreaterThanOrEqual(5); // seeded by `npm run db:seed:test`
  });

  afterAll(async () => {
    // Cleanup: only rows this run created (parameterized LIKE on the unique run prefix).
    await prisma.product.deleteMany({ where: { slug: { startsWith: RUN_PREFIX } } });
    vi.unstubAllEnvs();
    await prisma.$disconnect();
  });

  describe("service", () => {
    it("creates, reads, updates and deletes a product", async () => {
      const created = await service.createProduct(validProductInput({ slug: slug("crud") }));
      expect(created).toMatchObject({ slug: slug("crud"), category: "flowers", categoryName: "Flowers & Bouquets", rating: 0, reviewCount: 0 });

      expect(await service.getProductById(created.id)).toEqual(created);

      const updated = await service.updateProduct(created.id, validProductInput({ name: "Renamed Pot", price: 1500, compareAtPrice: 1800, availability: "sold-out" }));
      expect(updated).toMatchObject({ name: "Renamed Pot", price: 1500, compareAtPrice: 1800, availability: "sold-out", slug: slug("crud") });

      expect(await service.deleteProduct(created.id)).toBe(slug("crud"));
      expect(await service.getProductById(created.id)).toBeNull();
    });

    it("builds the slug from the name when none is given", async () => {
      const created = await service.createProduct(validProductInput({ name: `${RUN_PREFIX}Auto Slug Bear` }));
      expect(created.slug).toBe(`${RUN_PREFIX}auto-slug-bear`);
    });

    it("409 for a duplicate slug (unique constraint, P2002)", async () => {
      await service.createProduct(validProductInput({ slug: slug("dupe") }));
      await expect(service.createProduct(validProductInput({ slug: slug("dupe") }))).rejects.toMatchObject({ status: 409 });
    });

    it("400 with field errors for invalid input, 404 for unknown ids", async () => {
      await expect(service.createProduct(validProductInput({ price: -5 }))).rejects.toMatchObject({ status: 400, fieldErrors: { price: expect.any(Array) } });
      await expect(service.updateProduct("does-not-exist", validProductInput())).rejects.toMatchObject({ status: 404 });
      await expect(service.deleteProduct("does-not-exist")).rejects.toMatchObject({ status: 404 });
      // An id that can't exist is rejected before any query is sent.
      await expect(service.deleteProduct("'; DROP TABLE products; --")).rejects.toMatchObject({ status: 404 });
    });

    it("the database CHECK constraints are a second line of defence", async () => {
      // Bypass Zod on purpose: write directly with Prisma.
      const category = await prisma.category.findUniqueOrThrow({ where: { slug: "flowers" } });
      const bad = { slug: slug("check"), name: "Bad", categoryId: category.id, shortDescription: "x", description: "x", makingHours: 1, image: {} };
      // The error message names the constraint, so we know WHICH rule fired.
      await expect(prisma.product.create({ data: { ...bad, price: 0 } })).rejects.toThrow(/products_price_positive_check/);
      await expect(prisma.product.create({ data: { ...bad, price: 100, compareAtPrice: 50 } })).rejects.toThrow(/products_compare_at_price_check/);
      await expect(prisma.product.create({ data: { ...bad, price: 100, slug: "Bad Slug" } })).rejects.toThrow(/products_slug_format_check/);
      await expect(prisma.product.create({ data: { ...bad, price: 0 } })).rejects.toMatchObject({ code: "P2039" });
    });

    it("search is case-insensitive, filters by category and treats input literally", async () => {
      await service.createProduct(validProductInput({ slug: slug("search"), name: `Zebra Striped Clutch ${RUN_PREFIX}`, category: "bags" }));

      const found = await service.findProducts({ search: "ZEBRA STRIPED", category: "all", sort: "featured" });
      expect(found.map((p) => p.slug)).toContain(slug("search"));

      expect(await service.findProducts({ search: "zebra striped", category: "plushies", sort: "featured" })).toHaveLength(0);
      // "%" and "_" are not wildcards, and SQL-looking text is just text.
      expect(await service.findProducts({ search: "%", category: "all", sort: "featured" })).toHaveLength(0);
      expect(await service.findProducts({ search: "' OR 1=1 --", category: "all", sort: "featured" })).toHaveLength(0);
      // Category-name search ("Crochet Bags") finds products in that category.
      const bags = await service.findProducts({ search: "crochet bags", category: "all", sort: "featured" });
      expect(bags.length).toBeGreaterThan(0);
      expect(bags.every((p) => p.category === "bags")).toBe(true);
    });

    it("sorts by price", async () => {
      const ascending = await service.findProducts({ search: "", category: "all", sort: "price-asc" });
      expect(ascending.length).toBeGreaterThan(1);
      const prices = ascending.map((p) => p.price);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });
  });

  it("running the seed again creates nothing and changes no totals", async () => {
    const { seedCatalog } = await import("../prisma/seed-lib");
    const before = { categories: await prisma.category.count(), products: await prisma.product.count() };
    const result = await seedCatalog(prisma);
    expect(result).toMatchObject({ categoriesCreated: 0, productsCreated: 0, totals: before });
  });

  describe("API route handlers", () => {
    it("GET /api/products is public and supports search + filter", async () => {
      const response = await listRoute.GET(apiRequest("/api/products?q=tote&category=bags&sort=price-asc"));
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.query).toEqual({ search: "tote", category: "bags", sort: "price-asc" });
      expect(body.products.length).toBeGreaterThan(0);
      expect(body.products.every((p: { category: string }) => p.category === "bags")).toBe(true);
    });

    it("POST without login → 401, cross-site → 403, nothing is created", async () => {
      const body = validProductInput({ slug: slug("api-denied") });
      expect((await listRoute.POST(apiRequest("/api/products", { method: "POST", body }))).status).toBe(401);
      expect((await listRoute.POST(apiRequest("/api/products", { method: "POST", body, cookie: adminCookie(), origin: "https://evil.example" }))).status).toBe(403);
      expect(await prisma.product.findUnique({ where: { slug: slug("api-denied") } })).toBeNull();
    });

    it("admin POST → 201, PUT → 200, DELETE → 204, and the cache tag is expired each time", async () => {
      const cookie = adminCookie();
      const origin = "http://localhost:3000";
      vi.mocked(revalidateTag).mockClear();

      const createResponse = await listRoute.POST(apiRequest("/api/products", { method: "POST", body: validProductInput({ slug: slug("api") }), cookie, origin }));
      expect(createResponse.status).toBe(201);
      const { product } = await createResponse.json();

      const putResponse = await itemRoute.PUT(apiRequest(`/api/products/${product.id}`, { method: "PUT", body: validProductInput({ price: 999 }), cookie, origin }), context(product.id));
      expect(putResponse.status).toBe(200);
      expect((await putResponse.json()).product.price).toBe(999);

      const getResponse = await itemRoute.GET(apiRequest(`/api/products/${product.id}`), context(product.id));
      expect(getResponse.status).toBe(200);

      const deleteResponse = await itemRoute.DELETE(apiRequest(`/api/products/${product.id}`, { method: "DELETE", cookie, origin }), context(product.id));
      expect(deleteResponse.status).toBe(204);
      expect((await itemRoute.GET(apiRequest(`/api/products/${product.id}`), context(product.id))).status).toBe(404);

      expect(revalidateTag).toHaveBeenCalledTimes(3);
      expect(revalidateTag).toHaveBeenCalledWith("products", { expire: 0 });
    });

    it("rejects bad bodies: 400 invalid JSON / fields, 415 wrong content type, 409 duplicate slug", async () => {
      const cookie = adminCookie();
      const bad = new NextRequest("http://localhost:3000/api/products", { method: "POST", headers: { host: "localhost:3000", cookie, "content-type": "application/json" }, body: "{not json" });
      expect((await listRoute.POST(bad)).status).toBe(400);

      const textBody = new NextRequest("http://localhost:3000/api/products", { method: "POST", headers: { host: "localhost:3000", cookie, "content-type": "text/plain" }, body: "hi" });
      expect((await listRoute.POST(textBody)).status).toBe(415);

      const massAssignment = await listRoute.POST(apiRequest("/api/products", { method: "POST", body: validProductInput({ slug: slug("mass"), rating: 5 }), cookie }));
      expect(massAssignment.status).toBe(400);

      await listRoute.POST(apiRequest("/api/products", { method: "POST", body: validProductInput({ slug: slug("api-dupe") }), cookie }));
      const duplicate = await listRoute.POST(apiRequest("/api/products", { method: "POST", body: validProductInput({ slug: slug("api-dupe") }), cookie }));
      expect(duplicate.status).toBe(409);
    });

    it("PUT cannot change the slug (400) and the stored slug stays", async () => {
      const created = await service.createProduct(validProductInput({ slug: slug("fixed-slug") }));
      const response = await itemRoute.PUT(apiRequest(`/api/products/${created.id}`, { method: "PUT", body: validProductInput({ slug: "hijacked" }), cookie: adminCookie() }), context(created.id));
      expect(response.status).toBe(400);
      expect((await service.getProductById(created.id))?.slug).toBe(slug("fixed-slug"));
    });

    it("a name without Latin letters needs an explicit slug (400 on the slug field)", async () => {
      await expect(service.createProduct(validProductInput({ name: "भालू भालू" }))).rejects.toMatchObject({ status: 400, fieldErrors: { slug: expect.any(Array) } });
    });

    it("PUT / DELETE without login → 401 and the product is unchanged", async () => {
      const created = await service.createProduct(validProductInput({ slug: slug("protected") }));
      expect((await itemRoute.PUT(apiRequest(`/api/products/${created.id}`, { method: "PUT", body: validProductInput({ price: 1 }) }), context(created.id))).status).toBe(401);
      expect((await itemRoute.DELETE(apiRequest(`/api/products/${created.id}`, { method: "DELETE" }), context(created.id))).status).toBe(401);
      expect(await service.getProductById(created.id)).toEqual(created);
    });
  });
});

describe.skipIf(hasTestDatabase)("products on the test database", () => {
  it.skip("skipped: DATABASE_URL_TEST is not set (see .env.example)", () => {});
});
