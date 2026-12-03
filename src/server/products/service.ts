import "server-only";
/**
 * Product service: the ONE place that reads and writes products for the admin UI and the JSON API.
 * Callers are responsible for checking admin access first, and for invalidating the cache afterwards
 * (Server Actions: updateTag, Route Handlers: revalidateTag), because those APIs differ per caller.
 */
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { ProductQuery } from "@/lib/catalog-options";
import type { ImageUpload } from "@/lib/product-image-upload";
import { productCreateSchema, productUpdateSchema, slugify, type ProductUpdateInput } from "@/lib/product-schema";
import { availabilityToDb, badgeToDb, productInclude, toProduct } from "@/server/catalog/mappers";
import { buildProductOrderBy, buildProductWhere } from "@/server/catalog/query";
import type { Product, ProductImage } from "@/types/product";
import { mapPrismaError, ProductServiceError } from "./errors";

export { ProductServiceError } from "./errors";

const MAX_RESULTS = 200;

/** Product ids are cuid strings (or "p-001" for seeded rows); anything else can't exist. */
const isPlausibleId = (id: string) => /^[a-z0-9-]{1,40}$/i.test(id);

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const { formErrors, fieldErrors } = z.flattenError(result.error);
    const errors: Record<string, string[]> = { ...(fieldErrors as Record<string, string[]>) };
    if (formErrors.length) errors._form = formErrors;
    throw new ProductServiceError(400, "Please fix the highlighted fields.", errors);
  }
  return result.data;
}

async function categoryIdFor(slug: string): Promise<number> {
  const category = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
  if (!category) throw new ProductServiceError(422, "The selected category does not exist.", { category: ["Unknown category"] });
  return category.id;
}

function toWriteData(input: ProductUpdateInput, categoryId: number) {
  const { image } = input;
  return {
    name: input.name,
    categoryId,
    price: input.price,
    compareAtPrice: input.compareAtPrice,
    shortDescription: input.shortDescription,
    description: input.description,
    details: input.details,
    availability: availabilityToDb[input.availability],
    badges: input.badges.map((badge) => badgeToDb[badge]),
    featured: input.featured,
    makingHours: input.makingHours,
    stock: input.stock,
    ...(image && { image: toJson(image) }),
  } satisfies Prisma.ProductUncheckedUpdateInput;
}

const toJson = (image: ProductImage) => image as unknown as Prisma.InputJsonValue;

/**
 * The image JSON for an uploaded photo. It points at our own route, which streams the bytes from
 * PostgreSQL. `v` changes with every upload, so browsers never show an old cached photo.
 */
export const photoImageFor = (productId: string, alt: string, version = Date.now()): ProductImage => ({
  kind: "photo",
  src: `/api/product-images/${productId}?v=${version.toString(36)}`,
  alt,
});

type Tx = Prisma.TransactionClient;

/** Saves (or replaces) the uploaded photo and points the product at it. Runs inside the caller's transaction. */
async function savePhoto(tx: Tx, productId: string, name: string, upload: ImageUpload) {
  const data = { contentType: upload.contentType, bytes: upload.bytes, size: upload.bytes.byteLength };
  await tx.productImage.upsert({ where: { productId }, create: { productId, ...data }, update: data });
  return tx.product.update({ where: { id: productId }, data: { image: toJson(photoImageFor(productId, name)) }, include: productInclude });
}

/** The stored photo bytes, for GET /api/product-images/:productId. */
export async function getProductPhoto(productId: string) {
  if (!isPlausibleId(productId)) return null;
  return prisma.productImage.findUnique({ where: { productId }, select: { bytes: true, contentType: true, size: true } });
}

/** Search + category filter + sort, done by PostgreSQL. */
export async function findProducts(query: ProductQuery): Promise<Product[]> {
  const rows = await prisma.product.findMany({
    where: buildProductWhere(query),
    orderBy: buildProductOrderBy(query.sort),
    include: productInclude,
    take: MAX_RESULTS,
  });
  return rows.map(toProduct);
}

export async function getProductById(id: string): Promise<Product | null> {
  if (!isPlausibleId(id)) return null;
  const row = await prisma.product.findUnique({ where: { id }, include: productInclude });
  return row ? toProduct(row) : null;
}

/**
 * Creates a product. It needs its own image: either an uploaded photo (`upload`) or an illustration
 * chosen in `input.image`. Product + photo are saved in ONE transaction: both or neither.
 */
export async function createProduct(input: unknown, upload: ImageUpload | null = null): Promise<Product> {
  const data = parse(productCreateSchema, input);
  const slug = data.slug ?? slugify(data.name);
  if (!slug) throw new ProductServiceError(400, "Please fix the highlighted fields.", { slug: ["Could not build a slug from this name; enter one"] });
  if (!upload && !data.image) {
    throw new ProductServiceError(400, "Please fix the highlighted fields.", { image: ["Upload a photo or choose an illustration"] });
  }

  const categoryId = await categoryIdFor(data.category);
  try {
    const row = await prisma.$transaction(async (tx) => {
      // A photo's URL needs the new product id, so the row is created first with a temporary illustration.
      const placeholder: ProductImage = data.image ?? { kind: "illustration", motif: "tote", palette: { yarn: "#E6D6C2", accent: "#705548", backdrop: "#F1E5D8" } };
      const created = await tx.product.create({ data: { ...toWriteData(data, categoryId), image: toJson(placeholder), slug }, include: productInclude });
      return upload ? savePhoto(tx, created.id, data.name, upload) : created;
    });
    return toProduct(row);
  } catch (error) {
    return mapPrismaError(error);
  }
}

/**
 * Updates the editable fields. Image: a new upload replaces the photo; an illustration in `input.image`
 * switches to that illustration; neither keeps the current image.
 */
export async function updateProduct(id: string, input: unknown, upload: ImageUpload | null = null): Promise<Product> {
  if (!isPlausibleId(id)) throw new ProductServiceError(404, "Product not found.");
  const data = parse(productUpdateSchema, input);
  const categoryId = await categoryIdFor(data.category);
  try {
    const row = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({ where: { id }, data: toWriteData(data, categoryId), include: productInclude });
      if (upload) return savePhoto(tx, id, data.name, upload);
      // Keep an existing photo, but refresh its alt text when the product was renamed.
      const current = updated.image as Partial<ProductImage> | null;
      if (!data.image && current?.kind === "photo" && current.alt !== data.name) {
        return tx.product.update({ where: { id }, data: { image: toJson({ ...(current as ProductImage & { kind: "photo" }), alt: data.name }) }, include: productInclude });
      }
      return updated;
    });
    return toProduct(row);
  } catch (error) {
    return mapPrismaError(error);
  }
}

/** Hard delete of one product (by primary key). Returns the deleted slug. */
export async function deleteProduct(id: string): Promise<string> {
  if (!isPlausibleId(id)) throw new ProductServiceError(404, "Product not found.");
  try {
    const row = await prisma.product.delete({ where: { id }, select: { slug: true } });
    return row.slug;
  } catch (error) {
    return mapPrismaError(error);
  }
}
