import "server-only";
/**
 * Data-access layer. Pages and components ask these functions for data instead of querying the database
 * themselves. Since Day 15 the data comes from PostgreSQL (through Prisma) instead of the local arrays,
 * and the function names stayed the same, so pages only had to add `await`.
 *
 * Caching (Next.js Cache Components):
 * - `'use cache'` stores each result, so most page views don't query the database at all.
 * - `cacheTag("products")` / `cacheTag("categories")` label the results. When an admin creates, edits or
 *   deletes a product, the mutation expires the "products" tag and the next request reads fresh data.
 * - `cacheLife("max")` keeps results until a tag is expired (the catalogue changes only through the admin).
 */
import { cacheLife, cacheTag } from "next/cache";
import { parseProductQuery, type ProductQuery } from "@/lib/catalog-options";
import { SLUG_PATTERN } from "@/lib/product-schema";
import { prisma } from "@/server/db";
import { productInclude, toCategory, toProduct, toProductSummary } from "@/server/catalog/mappers";
import { buildProductOrderBy } from "@/server/catalog/query";
import { findProducts } from "@/server/products/service";
import type { Category, CategorySlug, Product, ProductSummary } from "@/types/product";

export { isCategorySlug, sortLabels } from "@/lib/catalog-options";

function productCache() {
  cacheLife("max");
  cacheTag("products");
}

/* ---------- Categories ---------- */

export async function getAllCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("max");
  cacheTag("categories");
  const rows = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return rows.map(toCategory);
}

export async function getCategoryBySlug(slug: string): Promise<Category | undefined> {
  return (await getAllCategories()).find((category) => category.slug === slug);
}

/** Number of products in each category, for the home page. */
export async function getCategoryProductCounts(): Promise<Partial<Record<CategorySlug, number>>> {
  "use cache";
  productCache();
  const rows = await prisma.category.findMany({ select: { slug: true, _count: { select: { products: true } } } });
  return Object.fromEntries(rows.map((row) => [row.slug, row._count.products]));
}

/* ---------- Products ---------- */

export async function getAllProducts(): Promise<Product[]> {
  "use cache";
  productCache();
  const rows = await prisma.product.findMany({ include: productInclude, orderBy: buildProductOrderBy("featured") });
  return rows.map(toProduct);
}

/** Every product in the small card shape, for the cart and wishlist in the browser. */
export async function getProductSummaries(): Promise<ProductSummary[]> {
  "use cache";
  productCache();
  return (await getAllProducts()).map(toProductSummary);
}

/**
 * Returns `undefined` when no product has that slug, so the caller decides how to handle it.
 * Impossible slugs are rejected before the cache, so random URLs can't fill it.
 */
export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  if (!SLUG_PATTERN.test(slug) || slug.length > 80) return undefined;
  return getProductBySlugCached(slug);
}

async function getProductBySlugCached(slug: string): Promise<Product | undefined> {
  "use cache";
  productCache();
  const row = await prisma.product.findUnique({ where: { slug }, include: productInclude });
  return row ? toProduct(row) : undefined;
}

export async function getProductsByCategory(slug: CategorySlug): Promise<Product[]> {
  return searchProducts({ search: "", category: slug, sort: "featured" });
}

export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  "use cache";
  productCache();
  const rows = await prisma.product.findMany({
    where: { featured: true },
    include: productInclude,
    orderBy: buildProductOrderBy("featured"),
    take: limit,
  });
  return rows.map(toProduct);
}

export async function getNewArrivals(limit = 4): Promise<Product[]> {
  "use cache";
  productCache();
  const rows = await prisma.product.findMany({ include: productInclude, orderBy: buildProductOrderBy("newest"), take: limit });
  return rows.map(toProduct);
}

/** Other products from the same category, used on the product page. */
export async function getRelatedProducts(product: Pick<Product, "slug" | "category">, limit = 4): Promise<Product[]> {
  // Only the two fields become the cache key (not the whole product with its description).
  return getRelatedProductsCached(product.slug, product.category, limit);
}

async function getRelatedProductsCached(slug: string, category: CategorySlug, limit: number): Promise<Product[]> {
  "use cache";
  productCache();
  const rows = await prisma.product.findMany({
    where: { category: { slug: category }, slug: { not: slug } },
    include: productInclude,
    orderBy: buildProductOrderBy("featured"),
    take: limit,
  });
  return rows.map(toProduct);
}

/**
 * Search + category filter + sort for the shop page, executed in PostgreSQL.
 * The query is re-parsed here, so even a caller passing raw values can't send anything unexpected.
 * Category + sort views (a small, fixed set) are cached; free-text searches go straight to the database,
 * so unique search strings can't fill the cache (design + security review finding).
 */
export async function searchProducts(query: ProductQuery): Promise<Product[]> {
  const safe = parseProductQuery({ q: query.search, category: query.category, sort: query.sort });
  return safe.search ? findProducts(safe) : browseProducts(safe.category, safe.sort);
}

async function browseProducts(category: ProductQuery["category"], sort: ProductQuery["sort"]): Promise<Product[]> {
  "use cache";
  productCache();
  return findProducts({ search: "", category, sort });
}
