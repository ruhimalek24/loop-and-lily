"use client";
// Client Component: holds the chosen quantity (useState) and updates the cart when the button is clicked.

import { Check, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import QuantityControl from "@/components/cart/QuantityControl";
import { Button } from "@/components/ui/Button";
import { addToCart, MAX_QUANTITY } from "@/store/cart";
import type { Availability } from "@/types/product";
import WishlistButton from "./WishlistButton";

interface PurchasePanelProps {
  slug: string;
  name: string;
  availability: Availability;
  /** Units in stock: the quantity can't go above it (the server checks again when the order is placed). */
  stock: number;
}

export default function PurchasePanel({ slug, name, availability, stock }: PurchasePanelProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const soldOut = availability === "sold-out" || stock <= 0;
  const maxQuantity = Math.max(1, Math.min(MAX_QUANTITY, stock));

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 2500);
    return () => clearTimeout(timer);
  }, [added]);

  const handleAdd = () => {
    addToCart(slug, quantity);
    setAdded(true);
    setQuantity(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {!soldOut && (
          <QuantityControl value={quantity} onChange={(next) => setQuantity(Math.min(maxQuantity, Math.max(1, next)))} label={`Quantity of ${name}`} />
        )}
        <Button size="lg" className="min-w-52 flex-1" onClick={handleAdd} disabled={soldOut} icon={added ? <Check size={18} /> : <ShoppingBag size={18} />}>
          {soldOut ? "Sold out" : added ? "Added to cart" : "Add to cart"}
        </Button>
      </div>
      <WishlistButton slug={slug} productName={name} variant="full" />
      <p className="min-h-5 text-sm text-sage-deep" aria-live="polite">
        {added && (
          <>
            Added to your cart.{" "}
            <Link href="/cart" className="font-medium text-charcoal underline underline-offset-4">
              View cart
            </Link>
          </>
        )}
        {!added && !soldOut && stock <= 5 && <span className="text-rose-deep">Only {stock} left in stock.</span>}
        {soldOut && <span className="text-cocoa">This piece is sold out. Save it to your wishlist and we&rsquo;ll make more soon.</span>}
      </p>
    </div>
  );
}
