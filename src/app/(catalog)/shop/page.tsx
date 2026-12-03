import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import ProductGridSkeleton from "@/components/catalog/ProductGridSkeleton";
import ShopCatalog from "@/components/catalog/ShopCatalog";
import ProductGrid from "@/components/product/ProductGrid";
import { ButtonLink } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import SectionHeading from "@/components/ui/SectionHeading";
import { getAllCategories, searchProducts } from "@/lib/catalog";
import { parseProductQuery } from "@/lib/catalog-options";
import { pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Shop",
  description: "Browse every handmade crochet piece: bags, bouquets, plushies, accessories and home decor.",
};

/*
 * /shop – full-stack search: URL → server → PostgreSQL → HTML.
 * <ShopCatalog> (client) only edits the URL. <ShopResults> (server) reads the search params, asks the
 * database (src/lib/catalog.ts → Prisma) and renders the matching cards.
 * <Suspense> is required because search params are only known per request; the heading is sent
 * immediately and the skeleton shows until the results are ready.
 */
export default function ShopPage({ searchParams }: PageProps<"/shop">) {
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
          <ShopResults searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function ShopResults({ searchParams }: Pick<PageProps<"/shop">, "searchParams">) {
  const query = parseProductQuery(await searchParams);
  const [categories, results] = await Promise.all([getAllCategories(), searchProducts(query)]);

  return (
    <ShopCatalog categories={categories.map(({ slug, name }) => ({ slug, name }))}>
      <p className="mb-6 text-sm text-cocoa" aria-live="polite">
        Showing {pluralize(results.length, "piece")}
        {query.search && (
          <>
            {" "}
            for <span className="font-medium text-charcoal">&ldquo;{query.search}&rdquo;</span>
          </>
        )}
      </p>
      {results.length > 0 ? (
        <ProductGrid products={results} priorityCount={4} />
      ) : (
        <EmptyState
          icon={SearchX}
          title="No pieces found"
          description="Nothing matches those filters. Try another word, or browse every category."
          action={<ButtonLink href="/shop">Clear filters</ButtonLink>}
        />
      )}
    </ShopCatalog>
  );
}
