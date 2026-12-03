"use client";
// Client Component: the counts come from the cart and wishlist saved in this browser.

import { Heart, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { useCartSummary } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";

function CountLink({ href, label, count, icon: Icon }: { href: string; label: string; count: number; icon: LucideIcon }) {
  return (
    <Link
      href={href}
      aria-label={`${label}${count ? `, ${count} item${count === 1 ? "" : "s"}` : ""}`}
      className="relative flex size-11 items-center justify-center rounded-full text-charcoal transition hover:bg-charcoal/6"
    >
      <Icon size={21} strokeWidth={1.6} />
      {count > 0 && (
        <span className="absolute top-1 right-0.5 flex h-[1.15rem] min-w-[1.15rem] items-center justify-center rounded-full bg-rose-deep px-1 text-[0.65rem] font-semibold text-cream">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

export default function HeaderActions() {
  const wishlist = useWishlist();
  const { itemCount } = useCartSummary();

  return (
    <div className="flex items-center gap-0.5">
      {/* Customer account (orders). Guests are sent to the login page from there. Not the admin area. */}
      <Link
        href="/account/orders"
        aria-label="Your account and orders"
        title="Your account and orders"
        className="flex size-11 items-center justify-center rounded-full text-charcoal transition hover:bg-charcoal/6"
      >
        <UserRound size={21} strokeWidth={1.6} />
      </Link>
      <CountLink href="/wishlist" label="Wishlist" count={wishlist.length} icon={Heart} />
      <CountLink href="/cart" label="Cart" count={itemCount} icon={ShoppingBag} />
    </div>
  );
}
