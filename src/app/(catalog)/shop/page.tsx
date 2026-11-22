import type { Metadata } from "next";
import { Suspense } from "react";
import ProductGridSkeleton from "@/components/catalog/ProductGridSkeleton";
import ShopCatalog from "@/components/catalog/ShopCatalog";
import SectionHeading from "@/components/ui/SectionHeading";
import { getAllCategories, getAllProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop",
  description: "Browse every handmade crochet piece: bags, bouquets, plushies, accessories and home decor.",
};

/*
 * /shop – a Server Component page that hands the data to one Client Component.
 * The server reads the catalogue; <ShopCatalog> (client) does the interactive filtering in the browser.
 * <Suspense> is required because ShopCatalog reads the URL's search params, which are only known per
 * request. The heading is sent immediately and the skeleton shows until the catalogue is ready.
 */
export default function ShopPage() {
  const categories = getAllCategories().map(({ slug, name }) => ({ slug, name }));

  return (
    <div className="container-page py-12 md:py-16">
      <SectionHeading
        as="h1"
        eyebrow="The collection"
        title="Shop all pieces"
        description="Every piece is crocheted by hand in small batches. Search, filter by category, or sort to find your favourite."
      />
      <div className="mt-10">
        <Suspense fallback={<ProductGridSkeleton />}>
          <ShopCatalog products={getAllProducts()} categories={categories} />
        </Suspense>
      </div>
    </div>
  );
}
