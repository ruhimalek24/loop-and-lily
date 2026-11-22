"use client";
// Client Component: adds to the cart on click and briefly confirms with "Added".

import { Check, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { addToCart } from "@/store/cart";

interface QuickAddButtonProps {
  slug: string;
  productName: string;
  disabled?: boolean;
}

export default function QuickAddButton({ slug, productName, disabled = false }: QuickAddButtonProps) {
  const [added, setAdded] = useState(false);

  // Reset the "Added" confirmation after a moment.
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(timer);
  }, [added]);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        addToCart(slug);
        setAdded(true);
      }}
      aria-label={disabled ? `${productName} is sold out` : `Add ${productName} to cart`}
      className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-charcoal/92 text-sm font-medium text-cream backdrop-blur transition duration-300 hover:bg-cocoa disabled:bg-charcoal/40"
    >
      {added ? <Check size={16} /> : <Plus size={16} />}
      <span aria-live="polite">{disabled ? "Sold out" : added ? "Added to cart" : "Quick add"}</span>
    </button>
  );
}
