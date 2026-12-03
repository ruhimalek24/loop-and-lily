import { Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AccountHeader from "@/components/account/AccountHeader";
import { ButtonLink } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { formatPrice, pluralize } from "@/lib/format";
import { requireCustomer } from "@/server/auth/customer";
import { listOrders } from "@/server/orders/service";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

/* /account/orders: the logged-in customer's own orders (the query is filtered by their customer id). */
export default function OrdersPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <Suspense fallback={<div className="skeleton h-96 rounded-[2rem]!" />}>
        <OrderList />
      </Suspense>
    </div>
  );
}

async function OrderList() {
  const customer = await requireCustomer("/account/orders");
  const orders = await listOrders(customer.id);

  return (
    <>
      <AccountHeader customer={customer} title="My orders" />
      {orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="When you place an order, it will appear here."
          action={<ButtonLink href="/shop">Start shopping</ButtonLink>}
        />
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((order) => (
            <li key={order.id}>
              <Link href={`/account/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] bg-white/80 p-6 shadow-soft transition hover:shadow-lift">
                <div>
                  <p className="font-display text-xl text-charcoal">Order #{order.id.slice(-8).toUpperCase()}</p>
                  <p className="mt-1 text-sm text-cocoa">
                    {dateFormat.format(new Date(order.createdAt))} · {pluralize(order.items.reduce((sum, item) => sum + item.quantity, 0), "item")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-charcoal">{formatPrice(order.total)}</p>
                  <p className="text-xs tracking-wide text-sage-deep uppercase">Placed</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
