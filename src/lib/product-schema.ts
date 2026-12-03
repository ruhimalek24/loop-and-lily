/**
 * Validation for product create / update (shared by the admin Server Actions and the JSON API).
 * - strictObject: unknown fields (id, rating, reviewCount, createdAt, ...) are REJECTED, so a client
 *   can't set values only the server should control ("mass assignment").
 * - The slug can be chosen when a product is created, but never changed afterwards: carts, wishlists
 *   and shared links all point at it.
 * - `image` here is only an illustration choice. An uploaded photo travels separately (it is a file, see
 *   src/lib/product-image-upload.ts); without either, an update keeps the current image.
 */
import { z } from "zod";
import { AVAILABILITIES, CATEGORY_SLUGS, PRODUCT_BADGES } from "@/lib/catalog-options";
import { illustrationImageSchema } from "@/lib/product-image-schema";

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_PRICE = 1_000_000;
export const MAX_STOCK = 10_000;

/** "Lily Market Tote!" → "lily-market-tote". Returns "" when nothing usable is left. */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // drop accents: "Café" → "Cafe"
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

const editableFields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  category: z.enum(CATEGORY_SLUGS, "Choose a category"),
  price: z.number("Price must be a number").int("Use whole rupees").positive("Price must be more than 0").max(MAX_PRICE),
  compareAtPrice: z.number().int("Use whole rupees").positive().max(MAX_PRICE).nullable().default(null),
  shortDescription: z.string().trim().min(10, "At least 10 characters").max(200),
  description: z.string().trim().min(20, "At least 20 characters").max(2000),
  details: z.array(z.string().trim().min(1).max(120)).max(12, "At most 12 detail lines").default([]),
  availability: z.enum(AVAILABILITIES, "Choose an availability"),
  badges: z
    .array(z.enum(PRODUCT_BADGES))
    .default([])
    .refine((badges) => new Set(badges).size === badges.length, "Each badge can be used once"),
  featured: z.boolean().default(false),
  makingHours: z.number("Making hours must be a number").int().min(1, "At least 1 hour").max(500),
  stock: z.number("Stock must be a number").int("Stock must be a whole number").min(0, "Stock can't be negative").max(MAX_STOCK),
  image: illustrationImageSchema.optional(),
};

type PriceFields = { price: number; compareAtPrice: number | null };
const compareAtAbovePrice = (value: PriceFields, ctx: z.RefinementCtx) => {
  if (value.compareAtPrice !== null && value.compareAtPrice <= value.price) {
    ctx.addIssue({ code: "custom", path: ["compareAtPrice"], message: "Compare-at price must be higher than the price" });
  }
};

export const productCreateSchema = z
  .strictObject({
    ...editableFields,
    slug: z.string().trim().toLowerCase().max(80).regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens").optional(),
  })
  .superRefine(compareAtAbovePrice);

export const productUpdateSchema = z.strictObject(editableFields).superRefine(compareAtAbovePrice);

export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
