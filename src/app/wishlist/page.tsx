import type { Metadata } from "next";
import SectionHeading from "@/components/ui/SectionHeading";
import WishlistView from "@/components/wishlist/WishlistView";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <SectionHeading as="h1" eyebrow="Saved for later" title="Your wishlist" />
      <div className="mt-10">
        <WishlistView />
      </div>
    </div>
  );
}
