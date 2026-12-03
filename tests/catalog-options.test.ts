import { describe, expect, it, vi } from "vitest";
import { isCategorySlug, MAX_SEARCH_LENGTH, parseProductQuery } from "@/lib/catalog-options";
import { buildProductOrderBy, buildProductWhere } from "@/server/catalog/query";

describe("parseProductQuery", () => {
  it("uses defaults for empty params", () => {
    expect(parseProductQuery({})).toEqual({ search: "", category: "all", sort: "featured" });
  });

  it("keeps valid values and trims the search", () => {
    expect(parseProductQuery({ q: "  tote ", category: "bags", sort: "price-asc" })).toEqual({ search: "tote", category: "bags", sort: "price-asc" });
  });

  it("falls back on unknown category / sort and takes the first of repeated params", () => {
    expect(parseProductQuery({ category: "weapons", sort: "DROP TABLE" })).toMatchObject({ category: "all", sort: "featured" });
    expect(parseProductQuery({ q: ["bear", "bag"], category: ["plushies", "bags"] })).toMatchObject({ search: "bear", category: "plushies" });
  });

  it("limits the search length", () => {
    expect(parseProductQuery({ q: "x".repeat(500) }).search).toHaveLength(MAX_SEARCH_LENGTH);
  });

  it("isCategorySlug only accepts the five categories", () => {
    expect(isCategorySlug("home-decor")).toBe(true);
    expect(isCategorySlug("Home-Decor")).toBe(false);
    expect(isCategorySlug(42)).toBe(false);
  });
});

describe("buildProductWhere / buildProductOrderBy", () => {
  it("has no conditions for the default query", () => {
    expect(buildProductWhere({ search: "", category: "all" })).toEqual({});
  });

  it("searches name, short description and category name, case-insensitively", () => {
    const where = buildProductWhere({ search: "rose", category: "bags" });
    expect(where.category).toEqual({ slug: "bags" });
    expect(where.OR).toHaveLength(3);
    expect(JSON.stringify(where.OR)).toContain('"mode":"insensitive"');
  });

  it("always ends the sort with slug so the order is stable", () => {
    for (const sort of ["featured", "newest", "price-asc", "price-desc", "rating"] as const) {
      expect(buildProductOrderBy(sort).at(-1)).toEqual({ slug: "asc" });
    }
  });
});

describe("escapeLike", () => {
  it("escapes LIKE wildcards and the escape character", async () => {
    const { escapeLike } = await import("@/server/catalog/query");
    expect(escapeLike("50%_off\\")).toBe(String.raw`50\%\_off\\`);
    expect(escapeLike("plain text")).toBe("plain text");
  });
});

describe("mapPrismaError / handleServiceError", () => {
  it("maps known Prisma codes to HTTP statuses and rethrows the rest", async () => {
    const { mapPrismaError } = await import("@/server/products/errors");
    const statusFor = (code: string) => {
      try {
        mapPrismaError({ code });
      } catch (error) {
        return (error as { status?: number }).status;
      }
    };
    expect(statusFor("P2002")).toBe(409);
    expect(statusFor("P2025")).toBe(404);
    expect(statusFor("P2003")).toBe(422);
    expect(statusFor("P2039")).toBe(422);
    const unknown = new Error("boom");
    expect(() => mapPrismaError(unknown)).toThrow(unknown);
  });

  it("an unexpected error becomes a generic 500 and its message is never logged", async () => {
    const { handleServiceError } = await import("@/server/http");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = handleServiceError(new Error("password=hunter2"));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Something went wrong." });
    expect(JSON.stringify(log.mock.calls)).not.toContain("hunter2");
    log.mockRestore();
  });
});
