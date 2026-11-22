"use client";
// Client Component: it reacts to clicks and reads the wishlist saved in the browser.

import { Heart } from "lucide-react";
import { toggleWishlist, useIsWishlisted } from "@/store/wishlist";

interface WishlistButtonProps {
  slug: string;
  productName: string;
  variant?: "icon" | "full";
}

export default function WishlistButton({ slug, productName, variant = "icon" }: WishlistButtonProps) {
  const saved = useIsWishlisted(slug);
  const label = saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`;

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={() => toggleWishlist(slug)}
        aria-pressed={saved}
        className={`inline-flex h-13 items-center justify-center gap-2 rounded-full border px-6 text-sm font-medium transition duration-300 ${
          saved ? "border-rose-deep bg-rose-soft text-rose-deep" : "border-charcoal/25 text-charcoal hover:border-charcoal"
        }`}
      >
        <Heart size={18} fill={saved ? "currentColor" : "none"} />
        {saved ? "Saved to wishlist" : "Add to wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggleWishlist(slug)}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={`flex size-10 items-center justify-center rounded-full bg-cream/90 shadow-soft backdrop-blur transition duration-300 hover:scale-110 ${
        saved ? "text-rose-deep" : "text-charcoal/70 hover:text-rose-deep"
      }`}
    >
      <Heart size={18} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
