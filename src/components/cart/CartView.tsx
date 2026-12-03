"use client";
// Client Component: the cart lives in this browser's localStorage, so it can only be read on the client.

import { AlertCircle, ArrowRight, Info, Lock, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import ProductImage from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { formatPrice, FREE_SHIPPING_THRESHOLD, pluralize } from "@/lib/format";
import { clearCart, removeFromCart, updateQuantity, useCartSummary } from "@/store/cart";
import { useHydrated } from "@/store/create-persistent-store";
import QuantityControl from "./QuantityControl";

export default function CartView() {
  const hydrated = useHydrated();
  const { lines, itemCount, subtotal, hasProblems } = useCartSummary();

  // Until the browser has loaded the saved cart, show a skeleton (not "your cart is empty").
  if (!hydrated) return <CartSkeleton />;

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Nothing in your basket yet. Find a handmade piece you love and it will wait for you here."
        action={
          <>
            <ButtonLink href="/shop" icon={<ArrowRight size={16} />}>
              Start shopping
            </ButtonLink>
            <ButtonLink href="/wishlist" variant="outline">
              View wishlist
            </ButtonLink>
          </>
        }
      />
    );
  }

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_24rem]">
      <section aria-label="Cart items">
        <ul className="divide-y divide-cocoa/12 border-y border-cocoa/12">
          {lines.map(({ product, quantity, lineTotal, problem }) => (
            <li key={product.slug} className="flex gap-4 py-6 sm:gap-6">
              <Link href={`/products/${product.slug}`} className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-2xl bg-cream-deep sm:w-32">
                <ProductImage image={product.image} label={product.name} sizes="128px" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl leading-tight font-medium text-charcoal sm:text-2xl">
                      <Link href={`/products/${product.slug}`} className="hover:text-cocoa">
                        {product.name}
                      </Link>
                    </h2>
                    <p className="mt-1 text-sm text-cocoa">{formatPrice(product.price)} each</p>
                    {problem && (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-rose-deep">
                        <AlertCircle size={14} aria-hidden="true" />
                        {problem}
                        {problem !== "Sold out" && ": lower the quantity"}
                        {problem === "Sold out" && ": remove it to check out"}
                      </p>
                    )}
                  </div>
                  <p className="font-medium whitespace-nowrap text-charcoal">{formatPrice(lineTotal)}</p>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                  <QuantityControl
                    size="sm"
                    value={quantity}
                    onChange={(next) => updateQuantity(product.slug, next)}
                    label={`Quantity of ${product.name}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeFromCart(product.slug)}
                    className="inline-flex items-center gap-1.5 text-sm text-cocoa transition hover:text-rose-deep"
                  >
                    <Trash2 size={15} aria-hidden="true" /> Remove<span className="sr-only"> {product.name}</span>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <Button variant="ghost" size="sm" className="mt-4" onClick={clearCart}>
          Clear cart
        </Button>
      </section>

      <aside className="rounded-[2rem] bg-white/80 p-7 shadow-soft lg:sticky lg:top-32" aria-label="Order summary">
        <h2 className="font-display text-2xl font-medium text-charcoal">Summary</h2>

        <div className="mt-5 rounded-2xl bg-sage-soft/70 p-4 text-sm text-charcoal">
          {remaining > 0 ? (
            <p>
              Add <strong>{formatPrice(remaining)}</strong> more for free shipping.
            </p>
          ) : (
            <p>You&rsquo;ve unlocked free shipping.</p>
          )}
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white" aria-hidden="true">
            <div className="h-full rounded-full bg-sage-deep transition-[width] duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-cocoa">Subtotal ({pluralize(itemCount, "item")})</dt>
            <dd className="font-medium text-charcoal">{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-cocoa">Shipping</dt>
            <dd className="text-charcoal">{remaining > 0 ? "Calculated at checkout" : "Free"}</dd>
          </div>
          <div className="flex justify-between border-t border-cocoa/15 pt-4 text-base">
            <dt className="font-medium text-charcoal">Estimated total</dt>
            <dd className="font-display text-2xl font-semibold text-charcoal">{formatPrice(subtotal)}</dd>
          </div>
        </dl>

        {/* Checkout needs a customer login: /checkout sends guests to the login page and back. */}
        {hasProblems || itemCount === 0 ? (
          <Button size="lg" className="mt-6 w-full" disabled aria-describedby="checkout-note">
            Checkout
          </Button>
        ) : (
          <ButtonLink href="/checkout" size="lg" className="mt-6 w-full" icon={<Lock size={16} />} aria-describedby="checkout-note">
            Checkout
          </ButtonLink>
        )}
        <p id="checkout-note" className="mt-3 flex gap-2 text-xs leading-relaxed text-cocoa">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {hasProblems
            ? "Some pieces are sold out or have less stock than you chose. Fix them above to check out."
            : "Demo store: no real payment is taken. Placing the order counts as a successful purchase."}
        </p>
      </aside>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div role="status" aria-label="Loading cart" className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-6">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-6">
            <div className="skeleton aspect-[4/5] w-32" />
            <div className="flex-1 space-y-3 pt-2">
              <div className="skeleton h-6 w-1/2" />
              <div className="skeleton h-4 w-1/4" />
            </div>
          </div>
        ))}
      </div>
      <div className="skeleton h-80 rounded-[2rem]!" />
    </div>
  );
}
