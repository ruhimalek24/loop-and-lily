import type { WishlistState } from "@/types/store";
import { useProductIndex } from "./catalog-index";
import { createPersistentStore, useStore } from "./create-persistent-store";

const isWishlist = (value: unknown): value is WishlistState =>
  Array.isArray(value) && value.every((slug) => typeof slug === "string");

const wishlistStore = createPersistentStore<WishlistState>("loop-and-lily:wishlist", [], isWishlist);

/** Saves the product if it isn't saved yet, otherwise removes it. */
export function toggleWishlist(slug: string): void {
  wishlistStore.setState((slugs) => (slugs.includes(slug) ? slugs.filter((item) => item !== slug) : [...slugs, slug]));
}

export function removeFromWishlist(slug: string): void {
  wishlistStore.setState((slugs) => slugs.filter((item) => item !== slug));
}

/** Only slugs that still match a product (old, deleted or edited data is ignored). */
export function useWishlist(): WishlistState {
  const index = useProductIndex();
  return useStore(wishlistStore).filter((slug) => index.has(slug));
}

export const useIsWishlisted = (slug: string): boolean => useStore(wishlistStore).includes(slug);
