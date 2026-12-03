"use client";
// Client Component: reads the wishlist saved in this browser.

import { ArrowRight, Heart } from "lucide-react";
import ProductGridSkeleton from "@/components/catalog/ProductGridSkeleton";
import ProductGrid from "@/components/product/ProductGrid";
import { ButtonLink } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { pluralize } from "@/lib/format";
import { useProductIndex } from "@/store/catalog-index";
import { useHydrated } from "@/store/create-persistent-store";
import { useWishlist } from "@/store/wishlist";
import type { ProductSummary } from "@/types/product";

export default function WishlistView() {
  const hydrated = useHydrated();
  const slugs = useWishlist();
  const index = useProductIndex();

  if (!hydrated) return <ProductGridSkeleton count={4} />;

  // Turn saved slugs back into products. The type guard tells TypeScript `undefined` was filtered out.
  const products = slugs.map((slug) => index.get(slug)).filter((product): product is ProductSummary => product !== undefined);

  if (products.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="No favourites yet"
        description="Tap the heart on any piece to save it here. Your wishlist is kept in this browser."
        action={
          <ButtonLink href="/shop" icon={<ArrowRight size={16} />}>
            Discover pieces
          </ButtonLink>
        }
      />
    );
  }

  return (
    <>
      <p className="mb-8 text-sm text-cocoa">{pluralize(products.length, "saved piece")}. Tap the heart again to remove one.</p>
      <ProductGrid products={products} />
    </>
  );
}
