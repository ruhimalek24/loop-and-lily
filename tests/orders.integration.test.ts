/**
 * Integration tests for stock, orders, customers and uploaded images: TEST database only
 * (day15_loop_lily_test; the connection guard refuses any other database).
 * Every row created here uses RUN_PREFIX (product slugs, customer emails). The cleanup at the end removes
 * only those rows; the seeded catalogue is never changed.
 */
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { validProductInput } from "./helpers/fixtures";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), updateTag: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));

const hasTestDatabase = Boolean(process.env.DATABASE_URL_TEST);
const RUN_PREFIX = `vitest-${Date.now().toString(36)}-`;
const slug = (name: string) => `${RUN_PREFIX}${name}`;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 4, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 9, 9]);

describe.skipIf(!hasTestDatabase)("stock, orders, customers and images on the test database", async () => {
  const { prisma } = await import("@/server/db");
  const products = await import("@/server/products/service");
  const customers = await import("@/server/customers/service");
  const orders = await import("@/server/orders/service");
  const imageRoute = await import("@/app/api/product-images/[productId]/route");

  const newProduct = (name: string, overrides: Record<string, unknown> = {}) => products.createProduct(validProductInput({ slug: slug(name), ...overrides }));
  let customerCount = 0;
  const newCustomer = async () => {
    const result = await customers.registerCustomer({ name: "Test Shopper", email: `${RUN_PREFIX}${++customerCount}@example.test`, password: "a long test password" });
    if (!result.ok) throw new Error("registration failed");
    return result.customer;
  };
  const stockOf = async (id: string) => (await prisma.product.findUniqueOrThrow({ where: { id }, select: { stock: true } })).stock;
  const getImage = (productId: string) =>
    imageRoute.GET(new NextRequest(`http://localhost:3000/api/product-images/${productId}`), { params: Promise.resolve({ productId }) });

  beforeAll(async () => {
    const [{ db }] = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
    expect(db).toBe("day15_loop_lily_test");
  });

  afterAll(async () => {
    // Only this run's rows. Orders first (customers with orders are protected by ON DELETE RESTRICT).
    await prisma.order.deleteMany({ where: { customer: { email: { startsWith: RUN_PREFIX } } } });
    await prisma.product.deleteMany({ where: { slug: { startsWith: RUN_PREFIX } } });
    await prisma.customer.deleteMany({ where: { email: { startsWith: RUN_PREFIX } } });
    await prisma.$disconnect();
  });

  describe("stock", () => {
    it("the database refuses negative stock (CHECK constraint)", async () => {
      const product = await newProduct("check-stock", { stock: 1 });
      await expect(prisma.product.update({ where: { id: product.id }, data: { stock: -1 } })).rejects.toThrow();
      expect(await stockOf(product.id)).toBe(1);
    });

    it("stock 0 shows as sold out, whatever the admin's label says", async () => {
      const product = await newProduct("zero", { stock: 0, availability: "in-stock" });
      expect(product.availability).toBe("sold-out");
      expect(product.availabilitySetting).toBe("in-stock");
    });

    it("two customers buying the last piece at the same time: exactly one succeeds, stock ends at 0", async () => {
      const product = await newProduct("last-one", { stock: 1 });
      const [a, b] = await Promise.all([newCustomer(), newCustomer()]);
      const results = await Promise.allSettled([
        orders.placeOrder(a.id, [{ slug: product.slug, quantity: 1 }]),
        orders.placeOrder(b.id, [{ slug: product.slug, quantity: 1 }]),
      ]);
      expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
      const failed = results.find((result) => result.status === "rejected");
      expect(failed?.status === "rejected" && failed.reason).toMatchObject({ status: 409 });
      expect(await stockOf(product.id)).toBe(0);
      expect(await prisma.orderItem.count({ where: { productId: product.id } })).toBe(1);
    });

    it("many parallel orders never oversell", async () => {
      const product = await newProduct("rush", { stock: 3 });
      const buyers = await Promise.all(Array.from({ length: 6 }, () => newCustomer()));
      const results = await Promise.allSettled(buyers.map((buyer) => orders.placeOrder(buyer.id, [{ slug: product.slug, quantity: 1 }])));
      expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(3);
      expect(await stockOf(product.id)).toBe(0);
    });

    it("one line without enough stock rolls back the WHOLE order", async () => {
      const plenty = await newProduct("plenty", { stock: 5 });
      const scarce = await newProduct("scarce", { stock: 1 });
      const customer = await newCustomer();
      await expect(
        orders.placeOrder(customer.id, [
          { slug: plenty.slug, quantity: 2 },
          { slug: scarce.slug, quantity: 2 },
        ]),
      ).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Not enough stock") });
      expect(await stockOf(plenty.id)).toBe(5); // the first decrement was undone
      expect(await stockOf(scarce.id)).toBe(1);
      expect(await orders.listOrders(customer.id)).toEqual([]);
    });

    it("refuses sold-out pieces, stock 0, unknown slugs, bad quantities and browser-sent prices", async () => {
      const labelledSoldOut = await newProduct("label-sold-out", { stock: 4, availability: "sold-out" });
      const empty = await newProduct("empty", { stock: 0 });
      const customer = await newCustomer();
      const place = (items: unknown) => orders.placeOrder(customer.id, items);
      await expect(place([{ slug: labelledSoldOut.slug, quantity: 1 }])).rejects.toMatchObject({ status: 409 });
      await expect(place([{ slug: empty.slug, quantity: 1 }])).rejects.toMatchObject({ status: 409 });
      await expect(place([{ slug: slug("missing"), quantity: 1 }])).rejects.toMatchObject({ status: 409 });
      for (const quantity of [0, -1, 1.5, 11]) await expect(place([{ slug: empty.slug, quantity }])).rejects.toMatchObject({ status: 400 });
      await expect(place([{ slug: empty.slug, quantity: 1, price: 1 }])).rejects.toMatchObject({ status: 400 });
      await expect(place([])).rejects.toMatchObject({ status: 400 });
      expect(await stockOf(labelledSoldOut.id)).toBe(4);
    });

    it("a successful order uses database prices, merges repeated lines and lowers the stock", async () => {
      const product = await newProduct("priced", { stock: 10, price: 1299 });
      const customer = await newCustomer();
      const order = await orders.placeOrder(customer.id, [
        { slug: product.slug, quantity: 2 },
        { slug: product.slug, quantity: 1 },
      ]);
      expect(order.total).toBe(3897);
      expect(order.items).toEqual([{ productId: product.id, productName: product.name, productSlug: product.slug, unitPrice: 1299, quantity: 3, lineTotal: 3897 }]);
      expect(await stockOf(product.id)).toBe(7);
    });
  });

  describe("order history", () => {
    it("customers only see their own orders", async () => {
      const product = await newProduct("mine", { stock: 5 });
      const [a, b] = await Promise.all([newCustomer(), newCustomer()]);
      const order = await orders.placeOrder(a.id, [{ slug: product.slug, quantity: 1 }]);
      expect(await orders.getOrder(a.id, order.id)).toMatchObject({ id: order.id });
      expect(await orders.getOrder(b.id, order.id)).toBeNull();
      expect(await orders.listOrders(b.id)).toEqual([]);
      expect((await orders.listOrders(a.id)).map((o) => o.id)).toEqual([order.id]);
      expect(await orders.getOrder(a.id, "../../etc")).toBeNull();
    });

    it("deleting a product keeps the order's name, price and total (snapshot)", async () => {
      const product = await newProduct("soon-gone", { stock: 5, price: 2500 });
      const customer = await newCustomer();
      const order = await orders.placeOrder(customer.id, [{ slug: product.slug, quantity: 2 }]);
      await products.deleteProduct(product.id);
      const after = await orders.getOrder(customer.id, order.id);
      expect(after?.total).toBe(5000);
      expect(after?.items).toEqual([{ productId: null, productName: product.name, productSlug: product.slug, unitPrice: 2500, quantity: 2, lineTotal: 5000 }]);
    });

    it("editing a product later does not change past orders", async () => {
      const product = await newProduct("repriced", { stock: 5, price: 1000 });
      const customer = await newCustomer();
      const order = await orders.placeOrder(customer.id, [{ slug: product.slug, quantity: 1 }]);
      await products.updateProduct(product.id, validProductInput({ name: "Renamed Piece", price: 9999, stock: 4 }));
      expect((await orders.getOrder(customer.id, order.id))?.items[0]).toMatchObject({ productName: product.name, unitPrice: 1000 });
    });
  });

  describe("customers", () => {
    it("duplicate emails are refused (case-insensitive) and passwords are never stored in plain text", async () => {
      const customer = await newCustomer();
      const again = await customers.registerCustomer({ name: "Copy", email: customer.email.toUpperCase(), password: "another long password" });
      expect(again).toMatchObject({ ok: false, fieldErrors: { email: [expect.stringContaining("already exists")] } });
      const row = await prisma.customer.findUniqueOrThrow({ where: { id: customer.id } });
      expect(row.passwordHash).toMatch(/^scrypt\$/);
      expect(row.passwordHash).not.toContain("a long test password");
    });

    it("login works with the right password only", async () => {
      const customer = await newCustomer();
      expect(await customers.authenticateCustomer({ email: customer.email.toUpperCase(), password: "a long test password" })).toEqual(customer);
      expect(await customers.authenticateCustomer({ email: customer.email, password: "wrong password!!" })).toBeNull();
      expect(await customers.authenticateCustomer({ email: `${RUN_PREFIX}nobody@example.test`, password: "a long test password" })).toBeNull();
    });
  });

  describe("uploaded product images (BYTEA)", () => {
    it("a new product with a photo: saved together, served with safe headers", async () => {
      const product = await products.createProduct(validProductInput({ slug: slug("photo"), image: undefined }), { bytes: PNG, contentType: "image/png" });
      expect(product.image).toMatchObject({ kind: "photo", alt: product.name, src: expect.stringMatching(new RegExp(`^/api/product-images/${product.id}\\?v=`)) });

      const response = await getImage(product.id);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(PNG);
    });

    it("a new product needs a photo or an illustration", async () => {
      await expect(products.createProduct(validProductInput({ slug: slug("no-image"), image: undefined }))).rejects.toMatchObject({ status: 400, fieldErrors: { image: expect.any(Array) } });
    });

    it("editing without a new photo keeps it; a new upload replaces it; deleting the product deletes the image", async () => {
      const product = await products.createProduct(validProductInput({ slug: slug("photo-edit"), image: undefined }), { bytes: PNG, contentType: "image/png" });
      const kept = await products.updateProduct(product.id, validProductInput({ name: "Photo Edit Renamed", image: undefined }));
      expect(kept.image).toMatchObject({ kind: "photo", src: product.image.kind === "photo" ? product.image.src : "", alt: "Photo Edit Renamed" });

      const replaced = await products.updateProduct(product.id, validProductInput({ image: undefined }), { bytes: WEBP, contentType: "image/webp" });
      expect(replaced.image.kind === "photo" && replaced.image.src).not.toBe(product.image.kind === "photo" && product.image.src);
      expect((await getImage(product.id)).headers.get("content-type")).toBe("image/webp");

      await products.deleteProduct(product.id);
      expect(await prisma.productImage.count({ where: { productId: product.id } })).toBe(0);
      expect((await getImage(product.id)).status).toBe(404);
    });

    it("a failed product save stores no image (one transaction)", async () => {
      await newProduct("taken-slug");
      const before = await prisma.productImage.count();
      await expect(products.createProduct(validProductInput({ slug: slug("taken-slug"), image: undefined }), { bytes: PNG, contentType: "image/png" })).rejects.toMatchObject({ status: 409 });
      expect(await prisma.productImage.count()).toBe(before);
    });

    it("the database itself refuses other content types (CHECK constraint)", async () => {
      const product = await newProduct("svg-attempt");
      await expect(prisma.productImage.create({ data: { productId: product.id, contentType: "image/svg+xml", bytes: PNG, size: PNG.length } })).rejects.toThrow();
    });

    it("unknown or malformed ids → 404", async () => {
      expect((await getImage("cnotarealid000")).status).toBe(404);
      expect((await getImage("../../etc/passwd")).status).toBe(404);
    });
  });
});

describe.skipIf(hasTestDatabase)("stock, orders, customers and images on the test database", () => {
  it.skip("skipped: DATABASE_URL_TEST is not set (see .env.example)", () => {});
});
