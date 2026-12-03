/**
 * Converts database rows (Prisma types) into the app's plain DTO types (src/types/product.ts).
 * - Enum values: Prisma uses IN_STOCK / BESTSELLER, the app uses "in-stock" / "bestseller".
 * - Dates become "YYYY-MM-DD" strings and JSON columns are validated, so the result can be cached
 *   and sent to Client Components safely.
 */
import type { Availability as DbAvailability, ProductBadge as DbBadge } from "@/generated/prisma/enums";
import { isCategorySlug } from "@/lib/catalog-options";
import { productImageSchema } from "@/lib/product-image-schema";
import type { Availability, Category, Product, ProductBadge, ProductImage, ProductSummary } from "@/types/product";

export const availabilityToDb: Record<Availability, DbAvailability> = {
  "in-stock": "IN_STOCK",
  "low-stock": "LOW_STOCK",
  "made-to-order": "MADE_TO_ORDER",
  "sold-out": "SOLD_OUT",
};
export const availabilityFromDb: Record<DbAvailability, Availability> = {
  IN_STOCK: "in-stock",
  LOW_STOCK: "low-stock",
  MADE_TO_ORDER: "made-to-order",
  SOLD_OUT: "sold-out",
};
export const badgeToDb: Record<ProductBadge, DbBadge> = { bestseller: "BESTSELLER", new: "NEW", limited: "LIMITED" };
export const badgeFromDb: Record<DbBadge, ProductBadge> = { BESTSELLER: "bestseller", NEW: "new", LIMITED: "limited" };

/** JSON from the database is still checked: a hand-edited row must not crash a page with a bad image. */
export const toProductImage = (value: unknown): ProductImage => productImageSchema.parse(value);

const toDateString = (date: Date): string => date.toISOString().slice(0, 10);

export interface ProductRow {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  shortDescription: string;
  description: string;
  details: string[];
  rating: number;
  reviewCount: number;
  availability: DbAvailability;
  badges: DbBadge[];
  featured: boolean;
  addedOn: Date;
  makingHours: number;
  stock: number;
  image: unknown;
  category: { slug: string; name: string };
}

export interface CategoryRow {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: unknown;
}

/** The `include` every product query uses, so ProductRow always has its category. */
export const productInclude = { category: { select: { slug: true, name: true } } } as const;

export function toProduct(row: ProductRow): Product {
  if (!isCategorySlug(row.category.slug)) throw new Error(`Unknown category slug in database: ${row.category.slug}`);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category.slug,
    categoryName: row.category.name,
    price: row.price,
    // `undefined` (not null) keeps the original optional-field shape of the Product type.
    ...(row.compareAtPrice !== null && { compareAtPrice: row.compareAtPrice }),
    shortDescription: row.shortDescription,
    description: row.description,
    details: row.details,
    rating: row.rating,
    reviewCount: row.reviewCount,
    // Out of stock always wins over the admin's label, so a product with stock 0 can never look buyable.
    availability: row.stock === 0 ? "sold-out" : availabilityFromDb[row.availability],
    availabilitySetting: availabilityFromDb[row.availability],
    stock: row.stock,
    badges: row.badges.map((badge) => badgeFromDb[badge]),
    featured: row.featured,
    addedOn: toDateString(row.addedOn),
    makingHours: row.makingHours,
    image: toProductImage(row.image),
  };
}

export function toProductSummary(product: Product): ProductSummary {
  const { id, slug, name, category, categoryName, price, compareAtPrice, rating, reviewCount, availability, badges, image, stock } = product;
  return { id, slug, name, category, categoryName, price, ...(compareAtPrice !== undefined && { compareAtPrice }), rating, reviewCount, availability, badges, image, stock };
}

export function toCategory(row: CategoryRow): Category {
  if (!isCategorySlug(row.slug)) throw new Error(`Unknown category slug in database: ${row.slug}`);
  return { slug: row.slug, name: row.name, tagline: row.tagline, description: row.description, image: toProductImage(row.image) };
}
