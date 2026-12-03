/** An expected, user-facing failure with the HTTP status the API should send. */
export class ProductServiceError extends Error {
  constructor(
    readonly status: 400 | 404 | 409 | 422,
    message: string,
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ProductServiceError";
  }
}

const prismaCode = (error: unknown): string | undefined =>
  typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : undefined;

/**
 * Translates known Prisma errors into ProductServiceError; anything unexpected is re-thrown unchanged
 * (the API turns it into a generic 500 without leaking details).
 */
export function mapPrismaError(error: unknown): never {
  switch (prismaCode(error)) {
    case "P2002": // unique constraint (slug)
      throw new ProductServiceError(409, "A product with this slug already exists.", { slug: ["This slug is already used"] });
    case "P2025": // record to update / delete not found
      throw new ProductServiceError(404, "Product not found.");
    case "P2003": // foreign key
      throw new ProductServiceError(422, "The selected category does not exist.", { category: ["Unknown category"] });
    case "P2039": // CHECK constraint (PostgreSQL 23514), the database's last line of defence
      throw new ProductServiceError(422, "The database rejected these values.");
    default:
      throw error;
  }
}
