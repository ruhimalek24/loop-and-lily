import type { Product } from "./product";

/** One cart entry saved in localStorage: only the slug and quantity, never a copy of the price. */
export interface CartItem {
  slug: string;
  quantity: number;
}

/** A cart entry joined with its product data, ready to display. `extends` adds fields to CartItem. */
export interface CartLine extends CartItem {
  product: Product;
  lineTotal: number;
}

/** The wishlist is just the list of saved product slugs. */
export type WishlistState = string[];

/** Everything the cart page needs to render a summary. */
export interface CartSummary {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
}
