/**
 * Unit tests for src/server/catalog/mappers.ts: database row → the Product object pages use.
 * Pure functions, no database: each test builds a fake row by hand.
 */
import { describe, expect, it } from "vitest";
import { toProduct, toProductSummary, type ProductRow } from "@/server/catalog/mappers";

const row = (overrides: Partial<ProductRow> = {}): ProductRow => ({
  id: "cprod001",
  slug: "test-tote",
  name: "Test Tote",
  price: 1500,
  compareAtPrice: null,
  shortDescription: "A short description.",
  description: "A longer description of the tote.",
  details: ["Cotton"],
  rating: 4.5,
  reviewCount: 3,
  availability: "IN_STOCK",
  badges: ["NEW"],
  featured: false,
  addedOn: new Date("2026-11-30T23:30:00Z"),
  makingHours: 5,
  stock: 4,
  image: { kind: "illustration", motif: "tote", palette: { yarn: "#E6D6C2", accent: "#705548", backdrop: "#F1E5D8" } },
  category: { slug: "bags", name: "Bags" },
  ...overrides,
});

describe("toProduct", () => {
  it("converts database enums and dates into the app's format", () => {
    const product = toProduct(row({ availability: "LOW_STOCK", badges: ["BESTSELLER", "LIMITED"] }));
    expect(product).toMatchObject({ availability: "low-stock", badges: ["bestseller", "limited"], category: "bags", categoryName: "Bags", addedOn: "2026-11-30" });
  });

  it("stock 0 is always shown as sold out, but the admin's own label is kept separately", () => {
    for (const availability of ["IN_STOCK", "LOW_STOCK", "MADE_TO_ORDER"] as const) {
      const product = toProduct(row({ stock: 0, availability }));
      expect(product.availability).toBe("sold-out");
      expect(product.availabilitySetting).not.toBe("sold-out");
    }
    expect(toProduct(row({ stock: 1 })).availability).toBe("in-stock");
  });

  it("a missing compare-at price is left out (not null); a real one is kept", () => {
    expect(toProduct(row())).not.toHaveProperty("compareAtPrice");
    expect(toProduct(row({ compareAtPrice: 1999 })).compareAtPrice).toBe(1999);
  });

  it("refuses a broken image JSON or an unknown category instead of rendering garbage", () => {
    expect(() => toProduct(row({ image: { kind: "photo" } }))).toThrow();
    expect(() => toProduct(row({ image: { kind: "illustration", motif: "<script>", palette: {} } }))).toThrow();
    expect(() => toProduct(row({ category: { slug: "weapons", name: "Weapons" } }))).toThrow("Unknown category slug");
  });
});

describe("toProductSummary", () => {
  it("keeps what cards and the cart need (including stock) and drops the long texts", () => {
    const summary = toProductSummary(toProduct(row({ compareAtPrice: 1999 })));
    expect(summary).toMatchObject({ slug: "test-tote", price: 1500, compareAtPrice: 1999, stock: 4, availability: "in-stock" });
    expect(summary).not.toHaveProperty("description");
    expect(summary).not.toHaveProperty("details");
  });
});
