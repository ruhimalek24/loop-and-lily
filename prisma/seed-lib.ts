/**
 * Copies the demo catalogue (src/data/*.ts) into the database.
 * CREATE-ONLY and idempotent: a row whose slug already exists is left exactly as it is, so running the
 * seed again never overwrites an admin's edits and never deletes anything.
 */
import type { PrismaClient, Prisma } from "../src/generated/prisma/client";
import { categories } from "../src/data/categories";
import { products } from "../src/data/products";
import { availabilityToDb, badgeToDb } from "../src/server/catalog/mappers";
import type { ProductImage } from "../src/types/product";

/** ProductImage is plain JSON data; TypeScript just cannot prove it for interfaces without an index signature. */
const toJson = (image: ProductImage) => image as unknown as Prisma.InputJsonValue;

export async function seedCatalog(prisma: PrismaClient) {
  let categoriesCreated = 0;
  let productsCreated = 0;

  for (const [index, category] of categories.entries()) {
    const existing = await prisma.category.findUnique({ where: { slug: category.slug }, select: { id: true } });
    if (existing) continue;
    await prisma.category.create({
      data: {
        slug: category.slug,
        name: category.name,
        tagline: category.tagline,
        description: category.description,
        image: toJson(category.image),
        sortOrder: index,
      },
    });
    categoriesCreated += 1;
  }

  const categoryIds = new Map((await prisma.category.findMany({ select: { id: true, slug: true } })).map((row) => [row.slug, row.id]));

  for (const product of products) {
    const existing = await prisma.product.findUnique({ where: { slug: product.slug }, select: { id: true } });
    if (existing) continue;
    const categoryId = categoryIds.get(product.category);
    if (categoryId === undefined) throw new Error(`Seed: category ${product.category} is missing`);
    await prisma.product.create({
      data: {
        id: product.id, // keep the original ids ("p-001", ...)
        slug: product.slug,
        name: product.name,
        categoryId,
        price: product.price,
        compareAtPrice: product.compareAtPrice ?? null,
        shortDescription: product.shortDescription,
        description: product.description,
        details: product.details,
        rating: product.rating,
        reviewCount: product.reviewCount,
        availability: availabilityToDb[product.availability],
        badges: product.badges.map((badge) => badgeToDb[badge]),
        featured: product.featured,
        addedOn: new Date(`${product.addedOn}T00:00:00Z`),
        makingHours: product.makingHours,
        image: toJson(product.image),
      },
    });
    productsCreated += 1;
  }

  const totals = { categories: await prisma.category.count(), products: await prisma.product.count() };
  return { categoriesCreated, productsCreated, totals };
}
