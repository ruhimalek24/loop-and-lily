/**
 * Pure functions that turn a ProductQuery into Prisma `where` / `orderBy` objects.
 * Prisma sends the search text as a bound parameter (ILIKE $1), so user input can never change the SQL.
 * Prisma does NOT escape the LIKE wildcards inside `contains`, though (a test caught this: searching "%"
 * returned every product), so escapeLike() makes \, % and _ match literally.
 */
import type { Prisma } from "@/generated/prisma/client";
import type { ProductQuery } from "@/lib/catalog-options";
import type { SortOption } from "@/types/product";

/** PostgreSQL's default LIKE escape character is the backslash. */
export const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (char) => `\\${char}`);

export function buildProductWhere({ search, category }: Pick<ProductQuery, "search" | "category">): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};
  if (category !== "all") where.category = { slug: category };

  const term = escapeLike(search.trim());
  if (term) {
    // Same fields the original in-browser search used: name, short description and category name.
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { shortDescription: { contains: term, mode: "insensitive" } },
      { category: { name: { contains: term, mode: "insensitive" } } },
    ];
  }
  return where;
}

/** Each sort ends with `slug` as a tie-breaker so the order is always stable. */
const orderBy: Record<SortOption, Prisma.ProductOrderByWithRelationInput[]> = {
  featured: [{ featured: "desc" }, { reviewCount: "desc" }, { slug: "asc" }],
  newest: [{ addedOn: "desc" }, { slug: "asc" }],
  "price-asc": [{ price: "asc" }, { slug: "asc" }],
  "price-desc": [{ price: "desc" }, { slug: "asc" }],
  rating: [{ rating: "desc" }, { reviewCount: "desc" }, { slug: "asc" }],
};

export const buildProductOrderBy = (sort: SortOption): Prisma.ProductOrderByWithRelationInput[] => orderBy[sort];
