import { CheckCircle2, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AccountHeader from "@/components/account/AccountHeader";
import { formatPrice } from "@/lib/format";
import { requireCustomer } from "@/server/auth/customer";
import { getOrder } from "@/server/orders/service";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeStyle: "short" });

export default function OrderPage({ params, searchParams }: PageProps<"/account/orders/[id]">) {
  return (
    <div className="container-page py-12 md:py-16">
      <Suspense fallback={<div className="skeleton h-96 rounded-[2rem]!" />}>
        <OrderDetail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderDetail({ params, searchParams }: PageProps<"/account/orders/[id]">) {
  const { id } = await params;
  const customer = await requireCustomer(`/account/orders/${id}`);
  // Filtered by BOTH order id and customer id: another customer's order is "not found".
  const order = await getOrder(customer.id, id);
  if (!order) notFound();
  const justPlaced = (await searchParams).placed === "1";

  return (
    <>
      <AccountHeader customer={customer} title={`Order #${order.id.slice(-8).toUpperCase()}`} />

      {justPlaced && (
        <p role="status" className="mt-8 flex items-start gap-3 rounded-2xl bg-sage-soft/80 px-5 py-4 text-charcoal">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-sage-deep" aria-hidden="true" />
          Thank you! Your order has been placed.
        </p>
      )}

      <div className="mt-8 rounded-[2rem] bg-white/80 p-6 shadow-soft md:p-8">
        <p className="text-sm text-cocoa">Placed on {dateFormat.format(new Date(order.createdAt))} · Status: Placed</p>
        <ul className="mt-6 divide-y divide-cocoa/12 border-y border-cocoa/12">
          {order.items.map((item, index) => (
            <li key={`${item.productSlug}-${index}`} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                {item.productId ? (
                  <Link href={`/products/${item.productSlug}`} className="font-medium text-charcoal hover:underline">
                    {item.productName}
                  </Link>
                ) : (
                  <span className="font-medium text-charcoal">
                    {item.productName} <span className="text-xs font-normal text-cocoa">(no longer available)</span>
                  </span>
                )}
                <p className="text-sm text-cocoa">
                  {item.quantity} × {formatPrice(item.unitPrice)}
                </p>
              </div>
              <p className="font-medium text-charcoal">{formatPrice(item.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex justify-between text-lg">
          <span className="font-medium text-charcoal">Total</span>
          <span className="font-display text-2xl font-semibold text-charcoal">{formatPrice(order.total)}</span>
        </div>
        <p className="mt-6 flex gap-2 text-xs leading-relaxed text-cocoa">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          Demo store: no real payment was taken. Placing the order counted as a successful purchase.
        </p>
      </div>
    </>
  );
}
