"use client";
/*
 * Client Component: shows the cart (from localStorage) and places the order through a Server Action.
 * The cart is cleared only AFTER the server confirms the order.
 */
import { AlertCircle, Info, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { placeOrderAction } from "@/app/checkout/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { formatPrice, pluralize } from "@/lib/format";
import { clearCart, useCartSummary } from "@/store/cart";
import { useHydrated } from "@/store/create-persistent-store";

export default function CheckoutView({ customerName, customerEmail }: { customerName: string; customerEmail: string }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const { lines, itemCount, subtotal, hasProblems } = useCartSummary();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!hydrated) return <div role="status" aria-label="Loading cart" className="skeleton h-80 rounded-[2rem]!" />;

  if (lines.length === 0) {
    return (
      <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Add a piece to your cart first." action={<ButtonLink href="/shop">Browse the shop</ButtonLink>} />
    );
  }

  const placeOrder = () => {
    setError(null);
    startTransition(async () => {
      const result = await placeOrderAction(lines.map(({ slug, quantity }) => ({ slug, quantity })));
      if (result.ok) {
        clearCart();
        router.push(`/account/orders/${result.orderId}?placed=1`);
      } else if (result.needsLogin) {
        router.push("/account/login?next=/checkout");
      } else {
        setError(result.error);
        router.refresh(); // fetch the latest stock so the cart warnings are up to date
      }
    });
  };

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_24rem]">
      <section aria-label="Order items" className="rounded-[2rem] bg-white/80 p-6 shadow-soft">
        <ul className="divide-y divide-cocoa/12">
          {lines.map(({ product, quantity, lineTotal, problem }) => (
            <li key={product.slug} className="flex justify-between gap-4 py-4">
              <div>
                <p className="font-medium text-charcoal">{product.name}</p>
                <p className="text-sm text-cocoa">
                  {quantity} × {formatPrice(product.price)}
                </p>
                {problem && <p className="mt-1 text-sm text-rose-deep">{problem}</p>}
              </div>
              <p className="font-medium whitespace-nowrap text-charcoal">{formatPrice(lineTotal)}</p>
            </li>
          ))}
        </ul>
        <Link href="/cart" className="mt-4 inline-block text-sm text-cocoa underline underline-offset-4 hover:text-charcoal">
          Edit cart
        </Link>
      </section>

      <aside className="rounded-[2rem] bg-white/80 p-7 shadow-soft" aria-label="Order summary">
        <p className="text-sm text-cocoa">
          Ordering as <span className="font-medium text-charcoal">{customerName}</span> ({customerEmail})
        </p>
        <div className="mt-5 flex justify-between border-t border-cocoa/15 pt-4">
          <span className="text-charcoal">Total ({pluralize(itemCount, "item")})</span>
          <span className="font-display text-2xl font-semibold text-charcoal">{formatPrice(subtotal)}</span>
        </div>

        {error && (
          <p role="alert" className="mt-4 flex gap-2 rounded-2xl bg-rose/15 px-4 py-3 text-sm text-charcoal">
            <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-deep" aria-hidden="true" />
            {error}
          </p>
        )}

        <Button size="lg" className="mt-6 w-full" onClick={placeOrder} disabled={pending || hasProblems || itemCount === 0}>
          {pending ? "Placing order…" : "Place order"}
        </Button>
        <p className="mt-3 flex gap-2 text-xs leading-relaxed text-cocoa">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {hasProblems
            ? "Some pieces are sold out or have less stock than you chose. Edit your cart first."
            : "Demo store: no real payment is taken. Placing the order counts as a successful purchase, and the stock is reduced."}
        </p>
      </aside>
    </div>
  );
}
