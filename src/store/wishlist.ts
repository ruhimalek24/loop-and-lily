import { getProductBySlug } from "@/lib/catalog";
import type { WishlistState } from "@/types/store";
import { createPersistentStore, useStore } from "./create-persistent-store";

const isWishlist = (value: unknown): value is WishlistState =>
  Array.isArray(value) && value.every((slug) => typeof slug === "string");

const wishlistStore = createPersistentStore<WishlistState>("loop-and-lily:wishlist", [], isWishlist);

/** Saves the product if it isn't saved yet, otherwise removes it. */
export function toggleWishlist(slug: string): void {
  if (!getProductBySlug(slug)) return;
  wishlistStore.setState((slugs) => (slugs.includes(slug) ? slugs.filter((item) => item !== slug) : [...slugs, slug]));
}

export function removeFromWishlist(slug: string): void {
  wishlistStore.setState((slugs) => slugs.filter((item) => item !== slug));
}

/** Only slugs that still match a product (old or edited data is ignored). */
export const useWishlist = (): WishlistState => useStore(wishlistStore).filter((slug) => Boolean(getProductBySlug(slug)));

export const useIsWishlisted = (slug: string): boolean => useStore(wishlistStore).includes(slug);
