import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";
import SectionHeading from "@/components/ui/SectionHeading";

export const metadata: Metadata = { title: "Your cart" };

/*
 * /cart – the page itself is a Server Component (static heading + metadata).
 * The cart contents come from localStorage, so they are rendered by the <CartView> Client Component.
 */
export default function CartPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <SectionHeading as="h1" eyebrow="Your basket" title="Shopping cart" />
      <div className="mt-10">
        <CartView />
      </div>
    </div>
  );
}
