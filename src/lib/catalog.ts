/**
 * Data-access layer. Pages and components ask these functions for data instead of importing the raw arrays,
 * so the data source could later become a database without touching any page.
 */
import { categories } from "@/data/categories";
import { products } from "@/data/products";
import type { Category, CategorySlug, Product, SortOption } from "@/types/product";

/* ---------- Lookups ---------- */

export function getAllProducts(): Product[] {
  return products;
}

export function getAllCategories(): Category[] {
  return categories;
}

/** Returns `undefined` when no product has that slug, so the caller decides how to handle it. */
export function getProductBySlug(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

/** Type guard: when it returns true, TypeScript narrows `value` from `string` to `CategorySlug`. */
export function isCategorySlug(value: string): value is CategorySlug {
  return categories.some((category) => category.slug === value);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}

export function getProductsByCategory(slug: CategorySlug): Product[] {
  return products.filter((product) => product.category === slug);
}

export function getFeaturedProducts(limit = 4): Product[] {
  return products.filter((product) => product.featured).slice(0, limit);
}

export function getNewArrivals(limit = 4): Product[] {
  return sortProducts(products, "newest").slice(0, limit);
}

/** Other products from the same category, used on the product page. */
export function getRelatedProducts(product: Product, limit = 4): Product[] {
  return products.filter((item) => item.category === product.category && item.slug !== product.slug).slice(0, limit);
}

/* ---------- Filtering and sorting (pure functions, shared by server and client) ---------- */

/** A function type: any function that compares two products the way Array.sort expects. */
type ProductComparator = (a: Product, b: Product) => number;

const comparators: Record<SortOption, ProductComparator> = {
  featured: (a, b) => Number(b.featured) - Number(a.featured) || b.reviewCount - a.reviewCount,
  newest: (a, b) => b.addedOn.localeCompare(a.addedOn),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
};

export const sortLabels: Record<SortOption, string> = {
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
};

/** Returns a new sorted array; the original is never mutated. */
export function sortProducts(list: Product[], sort: SortOption): Product[] {
  return [...list].sort(comparators[sort]);
}

export interface ProductQuery {
  search?: string;
  category?: CategorySlug | "all";
  sort?: SortOption;
}

/** Search (name, description, category name) + category filter + sort, in one typed function. */
export function queryProducts(list: Product[], { search = "", category = "all", sort = "featured" }: ProductQuery): Product[] {
  const term = search.trim().toLowerCase();
  const categoryNames = new Map(categories.map((item) => [item.slug, item.name.toLowerCase()]));

  const filtered = list.filter((product) => {
    if (category !== "all" && product.category !== category) return false;
    if (!term) return true;
    return [product.name, product.shortDescription, categoryNames.get(product.category) ?? ""].some((text) =>
      text.toLowerCase().includes(term),
    );
  });

  return sortProducts(filtered, sort);
}
