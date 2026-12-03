import type { ProductSummary } from "./product";

/** One cart entry saved in localStorage: only the slug and quantity, never a copy of the price. */
export interface CartItem {
  slug: string;
  quantity: number;
}

/** A cart entry joined with its product data, ready to display. `extends` adds fields to CartItem. */
export interface CartLine extends CartItem {
  product: ProductSummary;
  lineTotal: number;
  /** Why this line can't be bought right now ("Sold out", "Only 2 left"), or undefined when it can. */
  problem?: string;
}

/** The wishlist is just the list of saved product slugs. */
export type WishlistState = string[];

/** Everything the cart page needs to render a summary. */
export interface CartSummary {
  lines: CartLine[];
  /** Items that can be bought (lines with a problem are not counted). */
  itemCount: number;
  subtotal: number;
  /** True when at least one line must be fixed before checkout. */
  hasProblems: boolean;
}
