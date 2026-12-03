/**
 * The fixed option lists of the catalogue, as runtime values (the types in src/types/product.ts are
 * compile-time only). Safe to import from Client Components: no database or server code here.
 */
import type { ArtMotif, Availability, CategorySlug, ProductBadge, SortOption } from "@/types/product";

export const CATEGORY_SLUGS = ["bags", "flowers", "plushies", "accessories", "home-decor"] as const satisfies readonly CategorySlug[];
export const AVAILABILITIES = ["in-stock", "low-stock", "made-to-order", "sold-out"] as const satisfies readonly Availability[];
export const PRODUCT_BADGES = ["bestseller", "new", "limited"] as const satisfies readonly ProductBadge[];
export const SORT_OPTIONS = ["featured", "newest", "price-asc", "price-desc", "rating"] as const satisfies readonly SortOption[];
export const ART_MOTIFS = [
  "tote", "round-bag", "clutch", "tulips", "bouquet", "sunflower", "bear",
  "bunny", "octopus", "bucket-hat", "scrunchies", "coasters", "basket", "cushion",
] as const satisfies readonly ArtMotif[];

export const sortLabels: Record<SortOption, string> = {
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
};

/** Type guard: when it returns true, TypeScript narrows `value` from `string` to `CategorySlug`. */
export const isCategorySlug = (value: unknown): value is CategorySlug =>
  typeof value === "string" && (CATEGORY_SLUGS as readonly string[]).includes(value);

export const isSortOption = (value: unknown): value is SortOption =>
  typeof value === "string" && (SORT_OPTIONS as readonly string[]).includes(value);

export const MAX_SEARCH_LENGTH = 80;

export interface ProductQuery {
  search: string;
  category: CategorySlug | "all";
  sort: SortOption;
}

type RawParam = string | string[] | null | undefined;
const first = (value: RawParam): string => (Array.isArray(value) ? (value[0] ?? "") : (value ?? ""));

/**
 * Turns untrusted URL parameters (?q=&category=&sort=) into a safe, typed query.
 * Unknown categories / sorts fall back to the defaults; the search text is trimmed and length-limited.
 */
export function parseProductQuery(params: { q?: RawParam; category?: RawParam; sort?: RawParam }): ProductQuery {
  const category = first(params.category);
  const sort = first(params.sort);
  return {
    search: first(params.q).trim().slice(0, MAX_SEARCH_LENGTH),
    category: isCategorySlug(category) ? category : "all",
    sort: isSortOption(sort) ? sort : "featured",
  };
}
