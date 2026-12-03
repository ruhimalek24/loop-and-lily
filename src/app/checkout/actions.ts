"use server";
/*
 * CHECKOUT Server Action (simulated payment: placing the order IS the successful purchase).
 * - Customer login required (checked here again, not only on the page).
 * - The browser sends only slugs + quantities; prices and stock come from the database inside one
 *   transaction (src/server/orders/service.ts).
 * - Stock changed, so the cached catalogue ("products" tag) is expired: the shop shows the new stock at once.
 */
import { updateTag } from "next/cache";
import { getCurrentCustomer } from "@/server/auth/customer";
import { OrderError, placeOrder } from "@/server/orders/service";

export type PlaceOrderResult = { ok: true; orderId: string } | { ok: false; error: string; needsLogin?: boolean };

export async function placeOrderAction(items: { slug: string; quantity: number }[]): Promise<PlaceOrderResult> {
  const customer = await getCurrentCustomer();
  if (!customer) return { ok: false, error: "Please log in to place your order.", needsLogin: true };

  try {
    const order = await placeOrder(customer.id, items);
    updateTag("products");
    return { ok: true, orderId: order.id };
  } catch (error) {
    if (error instanceof OrderError) return { ok: false, error: error.message };
    throw error;
  }
}
