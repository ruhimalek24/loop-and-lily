import { describe, expect, it } from "vitest";
import { productCreateSchema, productUpdateSchema, slugify } from "@/lib/product-schema";
import { readProductForm } from "@/lib/product-form";
import { products } from "@/data/products";
import { productImageSchema } from "@/lib/product-image-schema";
import { SLUG_PATTERN } from "@/lib/product-schema";
import { validProductInput } from "./helpers/fixtures";

describe("slugify", () => {
  it.each([
    ["Lily Market Tote", "lily-market-tote"],
    ["  Café & Crème!! ", "cafe-and-creme"],
    ["---", ""],
    ["Bear 2.0 (XL)", "bear-2-0-xl"],
  ])("%s → %s", (input, expected) => expect(slugify(input)).toBe(expected));
});

describe("productCreateSchema", () => {
  it("accepts a valid product and applies defaults", () => {
    const minimal: Record<string, unknown> = validProductInput();
    delete minimal.compareAtPrice;
    delete minimal.badges;
    const result = productCreateSchema.parse(minimal);
    expect(result.compareAtPrice).toBeNull();
    expect(result.badges).toEqual([]);
  });

  it("rejects fields the server controls (mass assignment)", () => {
    for (const extra of [{ id: "p-999" }, { rating: 5 }, { reviewCount: 1000 }, { createdAt: "2020-01-01" }]) {
      expect(productCreateSchema.safeParse(validProductInput(extra)).success).toBe(false);
    }
  });

  it.each([
    ["price 0", { price: 0 }],
    ["fractional price", { price: 10.5 }],
    ["price as string", { price: "100" }],
    ["compare-at not higher", { price: 1000, compareAtPrice: 900 }],
    ["unknown category", { category: "weapons" }],
    ["unknown availability", { availability: "lost" }],
    ["duplicate badge", { badges: ["new", "new"] }],
    ["bad slug", { slug: "Not A Slug!" }],
    ["photo image (admin can only pick illustrations)", { image: { kind: "photo", src: "https://evil.example/x.png", alt: "" } }],
    ["bad colour", { image: { kind: "illustration", motif: "tote", palette: { yarn: "red", accent: "#000000", backdrop: "#ffffff" } } }],
    ["too short description", { description: "short" }],
  ])("rejects %s", (_label, override) => {
    expect(productCreateSchema.safeParse(validProductInput(override)).success).toBe(false);
  });

  it("lower-cases and trims an explicit slug", () => {
    expect(productCreateSchema.parse(validProductInput({ slug: "  My-Slug " })).slug).toBe("my-slug");
  });

  it("update schema does not allow changing the slug", () => {
    expect(productUpdateSchema.safeParse(validProductInput({ slug: "new-slug" })).success).toBe(false);
    expect(productUpdateSchema.safeParse(validProductInput()).success).toBe(true);
  });
});

describe("readProductForm", () => {
  const form = (entries: [string, string][]) => {
    const data = new FormData();
    for (const [key, value] of entries) data.append(key, value);
    return data;
  };

  it("converts strings into the typed input", () => {
    const { input, values } = readProductForm(
      form([
        ["name", "Bear"],
        ["slug", "bear-x"],
        ["price", "1500"],
        ["compareAtPrice", ""],
        ["details", "Line one\r\n\r\n  Line two  "],
        ["badges", "new"],
        ["badges", "limited"],
        ["featured", "on"],
        ["makingHours", "abc"],
        ["stock", "7"],
        ["imageSource", "illustration"],
        ["motif", "bear"],
      ]),
      { includeSlug: true },
    );
    expect(input).toMatchObject({ name: "Bear", slug: "bear-x", price: 1500, compareAtPrice: null, details: ["Line one", "Line two"], badges: ["new", "limited"], featured: true });
    expect(Number.isNaN(input.makingHours)).toBe(true);
    expect(input.stock).toBe(7);
    expect(input.image).toMatchObject({ kind: "illustration", motif: "bear" });
    expect(values.badges).toEqual(["new", "limited"]);
  });

  it("drops the slug when editing, and empty numbers become undefined", () => {
    const { input } = readProductForm(form([["slug", "sneaky"], ["price", ""]]), { includeSlug: false });
    expect(input).not.toHaveProperty("slug");
    expect(input.price).toBeUndefined();
    expect(input.featured).toBe(false);
  });

  it("only sends an illustration when 'Illustration' is selected (a photo travels as a file)", () => {
    expect(readProductForm(form([["imageSource", "photo"], ["motif", "bear"]]), { includeSlug: false }).input).not.toHaveProperty("image");
    expect(readProductForm(form([["motif", "bear"]]), { includeSlug: false }).input).not.toHaveProperty("image");
  });
});

describe("stock in the product schema", () => {
  it.each([
    [0, true],
    [10_000, true],
    [-1, false],
    [1.5, false],
    [10_001, false],
    [undefined, false],
  ])("stock %s → valid: %s", (stock, ok) => {
    expect(productCreateSchema.safeParse(validProductInput({ stock })).success).toBe(ok);
  });
});

describe("admin form and schema agree", () => {
  it("a complete form, as the admin page posts it, passes the create schema", () => {
    const data = new FormData();
    const fields: [string, string][] = [
      ["name", "Sage Mini Basket"], ["slug", ""], ["category", "home-decor"], ["price", "899"], ["compareAtPrice", "1099"],
      ["shortDescription", "A small sage basket for keys and coins."], ["description", "Worked in thick cotton rope yarn, it keeps its shape."],
      ["details", "Cotton rope\n12 cm wide"], ["availability", "made-to-order"], ["badges", "new"], ["featured", "on"], ["makingHours", "4"], ["stock", "3"],
      ["imageSource", "illustration"], ["motif", "basket"], ["yarn", "#A8B5A0"], ["accent", "#705548"], ["backdrop", "#E6EBE0"],
    ];
    for (const [key, value] of fields) data.append(key, value);
    const result = productCreateSchema.safeParse(readProductForm(data, { includeSlug: true }).input);
    expect(result.success).toBe(true);
  });

  it("a non-number compare-at price is reported on that field", () => {
    const data = new FormData();
    data.append("compareAtPrice", "abc");
    const result = productCreateSchema.safeParse({ ...validProductInput(), compareAtPrice: readProductForm(data, { includeSlug: true }).input.compareAtPrice });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((issue) => issue.path[0] === "compareAtPrice")).toBe(true);
  });
});

describe("seed data (src/data/products.ts) satisfies the database rules", () => {
  it.each(products.map((product) => [product.slug, product] as const))("%s", (_slug, product) => {
    expect(product.slug).toMatch(SLUG_PATTERN);
    expect(product.price).toBeGreaterThan(0);
    if (product.compareAtPrice !== undefined) expect(product.compareAtPrice).toBeGreaterThan(product.price);
    expect(product.makingHours).toBeGreaterThan(0);
    expect(product.rating).toBeGreaterThanOrEqual(0);
    expect(product.rating).toBeLessThanOrEqual(5);
    expect(productImageSchema.safeParse(product.image).success).toBe(true);
  });
});
