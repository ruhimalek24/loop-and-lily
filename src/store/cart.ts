import { useMemo } from "react";
import type { CartItem, CartLine, CartSummary } from "@/types/store";
import { useProductIndex } from "./catalog-index";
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

/**
 * Adds a product, or increases its quantity if it is already in the cart.
 * The buttons that call this are disabled for sold-out pieces, and the summary below ignores slugs that
 * are not in the catalogue, so an unknown slug never shows up in the cart.
 */
export function addToCart(slug: string, quantity = 1): void {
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
  const index = useProductIndex();

  return useMemo(() => {
    const lines: CartLine[] = items.flatMap((item) => {
      const product = index.get(item.slug);
      // Products deleted by the admin simply disappear from the cart.
      if (!product) return [];
      // Sold-out / low-stock lines stay visible with a warning, but don't count towards the subtotal.
      // (The real check happens on the server, inside the order transaction.)
      const problem =
        product.availability === "sold-out" ? "Sold out" : item.quantity > product.stock ? `Only ${product.stock} left` : undefined;
      return [{ ...item, product, lineTotal: product.price * item.quantity, ...(problem && { problem }) }];
    });
    const buyable = lines.filter((line) => !line.problem);

    return {
      lines,
      itemCount: buyable.reduce((total, line) => total + line.quantity, 0),
      subtotal: buyable.reduce((total, line) => total + line.lineTotal, 0),
      hasProblems: buyable.length !== lines.length,
    };
  }, [items, index]);
}
