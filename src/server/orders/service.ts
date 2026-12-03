import "server-only";
/**
 * Orders (simulated payment: a placed order counts as a successful purchase; no money is taken).
 *
 * placeOrder runs in ONE database transaction:
 *  1. read the products (prices always come from the database, never from the browser)
 *  2. for each line: UPDATE products SET stock = stock - qty WHERE id = ? AND stock >= qty AND not sold out
 *     PostgreSQL locks the row and re-checks the WHERE after any concurrent update, so two shoppers can't
 *     both buy the last piece: the second update changes 0 rows → the whole order is rolled back.
 *  3. create the order + items with SNAPSHOTS (name, slug, unit price), so history survives product edits
 *     and deletions.
 * Stock never changes when someone only views a product or adds it to the cart.
 */
import { z } from "zod";
import { prisma } from "@/server/db";

export class OrderError extends Error {
  constructor(
    readonly status: 400 | 409,
    message: string,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

export const MAX_ORDER_QUANTITY = 10;

const orderItemsSchema = z
  .array(
    z.strictObject({
      slug: z.string().min(1).max(80),
      quantity: z.number().int().min(1).max(MAX_ORDER_QUANTITY),
    }),
  )
  .min(1, "Your cart is empty.")
  .max(30);

export interface OrderLine {
  productId: string | null;
  productName: string;
  productSlug: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderDetails {
  id: string;
  status: "placed";
  total: number;
  createdAt: string;
  items: OrderLine[];
}

const orderSelect = {
  id: true,
  total: true,
  createdAt: true,
  items: {
    orderBy: { id: "asc" },
    select: { productId: true, productName: true, productSlug: true, unitPrice: true, quantity: true, lineTotal: true },
  },
} as const;

type OrderRow = { id: string; total: number; createdAt: Date; items: OrderLine[] };
const toOrder = (row: OrderRow): OrderDetails => ({ ...row, status: "placed", createdAt: row.createdAt.toISOString() });

export async function placeOrder(customerId: string, rawItems: unknown): Promise<OrderDetails> {
  const parsed = orderItemsSchema.safeParse(rawItems);
  if (!parsed.success) throw new OrderError(400, parsed.error.issues[0]?.message ?? "Invalid cart.");

  // The same product twice in the request → one line with the quantities added up.
  const wanted = new Map<string, number>();
  for (const { slug, quantity } of parsed.data) wanted.set(slug, (wanted.get(slug) ?? 0) + quantity);
  for (const [slug, quantity] of wanted) {
    if (quantity > MAX_ORDER_QUANTITY) throw new OrderError(400, `You can order at most ${MAX_ORDER_QUANTITY} of "${slug}".`);
  }

  const row = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { slug: { in: [...wanted.keys()] } },
      select: { id: true, slug: true, name: true, price: true, stock: true, availability: true },
    });
    const bySlug = new Map(products.map((product) => [product.slug, product]));

    const lines: OrderLine[] = [];
    for (const [slug, quantity] of wanted) {
      const product = bySlug.get(slug);
      if (!product) throw new OrderError(409, `A piece in your cart ("${slug}") is no longer available.`);
      if (product.availability === "SOLD_OUT" || product.stock === 0) throw new OrderError(409, `"${product.name}" is sold out.`);

      const { count } = await tx.product.updateMany({
        where: { id: product.id, stock: { gte: quantity }, availability: { not: "SOLD_OUT" } },
        data: { stock: { decrement: quantity } },
      });
      if (count === 0) {
        throw new OrderError(409, `Not enough stock for "${product.name}". Please lower the quantity and try again.`);
      }
      lines.push({
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        unitPrice: product.price,
        quantity,
        lineTotal: product.price * quantity,
      });
    }

    return tx.order.create({
      data: { customerId, total: lines.reduce((sum, line) => sum + line.lineTotal, 0), items: { create: lines } },
      select: orderSelect,
    });
  });

  return toOrder(row);
}

/** The customer's own orders, newest first. */
export async function listOrders(customerId: string): Promise<OrderDetails[]> {
  const rows = await prisma.order.findMany({ where: { customerId }, orderBy: { createdAt: "desc" }, select: orderSelect, take: 100 });
  return rows.map(toOrder);
}

/**
 * One order, ONLY if it belongs to this customer. Someone else's order id gives null (shown as 404),
 * so a customer can't even learn that the order exists.
 */
export async function getOrder(customerId: string, orderId: string): Promise<OrderDetails | null> {
  if (!/^[a-z0-9]{1,40}$/.test(orderId)) return null;
  const row = await prisma.order.findFirst({ where: { id: orderId, customerId }, select: orderSelect });
  return row ? toOrder(row) : null;
}
