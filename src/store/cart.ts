import { useMemo } from "react";
import { getProductBySlug } from "@/lib/catalog";
import type { CartItem, CartLine, CartSummary } from "@/types/store";
import { createPersistentStore, useStore } from "./create-persistent-store";

export const MAX_QUANTITY = 10;

const isCartItem = (value: unknown): value is CartItem =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as CartItem).slug === "string" &&
  Number.isInteger((value as CartItem).quantity) &&
  (value as CartItem).quantity > 0;

const isCart = (value: unknown): value is CartItem[] => Array.isArray(value) && value.every(isCartItem);

const cartStore = createPersistentStore<CartItem[]>("loop-and-lily:cart", [], isCart);

const clamp = (quantity: number): number => Math.min(MAX_QUANTITY, Math.max(1, Math.round(quantity)));

/* ---------- Actions (typed functions that update the store) ---------- */

/** Adds a product, or increases its quantity if it is already in the cart. Sold-out items are ignored. */
export function addToCart(slug: string, quantity = 1): void {
  const product = getProductBySlug(slug);
  if (!product || product.availability === "sold-out") return;

  cartStore.setState((items) => {
    const existing = items.find((item) => item.slug === slug);
    if (!existing) return [...items, { slug, quantity: clamp(quantity) }];
    return items.map((item) => (item.slug === slug ? { ...item, quantity: clamp(item.quantity + quantity) } : item));
  });
}

export function updateQuantity(slug: string, quantity: number): void {
  cartStore.setState((items) => items.map((item) => (item.slug === slug ? { ...item, quantity: clamp(quantity) } : item)));
}

export function removeFromCart(slug: string): void {
  cartStore.setState((items) => items.filter((item) => item.slug !== slug));
}

export function clearCart(): void {
  cartStore.setState([]);
}

/* ---------- Hooks (read state in Client Components) ---------- */

export const useCartItems = (): CartItem[] => useStore(cartStore);

/** Joins saved cart items with the current product data and calculates the totals. */
export function useCartSummary(): CartSummary {
  const items = useCartItems();

  return useMemo(() => {
    const lines: CartLine[] = items.flatMap((item) => {
      const product = getProductBySlug(item.slug);
      // Skip entries for products that no longer exist in the catalogue.
      return product ? [{ ...item, product, lineTotal: product.price * item.quantity }] : [];
    });

    return {
      lines,
      itemCount: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce((total, line) => total + line.lineTotal, 0),
    };
  }, [items]);
}
