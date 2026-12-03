import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutView from "@/components/checkout/CheckoutView";
import SectionHeading from "@/components/ui/SectionHeading";
import { requireCustomer } from "@/server/auth/customer";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

/*
 * /checkout – customers only. A guest is sent to /account/login?next=/checkout and comes back here after
 * logging in. The cart lives in this browser (localStorage), so it is still there after the login.
 */
export default function CheckoutPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <SectionHeading as="h1" eyebrow="Almost yours" title="Checkout" />
      <div className="mt-10">
        <Suspense fallback={<div className="skeleton h-80 rounded-[2rem]!" />}>
          <CheckoutForCustomer />
        </Suspense>
      </div>
    </div>
  );
}

async function CheckoutForCustomer() {
  const customer = await requireCustomer("/checkout");
  return <CheckoutView customerName={customer.name} customerEmail={customer.email} />;
}
