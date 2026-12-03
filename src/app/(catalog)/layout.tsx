import { Suspense } from "react";
import CategoryNav, { CategoryNavList } from "@/components/catalog/CategoryNav";
import { getAllCategories } from "@/lib/catalog";

/*
 * NESTED LAYOUT for the (catalog) route group.
 * - "(catalog)" is a route group: the brackets keep the folder name OUT of the URL,
 *   so app/(catalog)/shop/page.tsx is still just "/shop".
 * - This layout wraps /shop, /categories/[slug] and /products/[slug], and sits INSIDE the root layout:
 *     RootLayout (header + footer) → CatalogLayout (category bar) → page
 * - Pages outside the group (home, about, cart…) don't get the category bar.
 */
export default async function CatalogLayout({ children }: { children: React.ReactNode }) {
  const categories = (await getAllCategories()).map(({ slug, name }) => ({ slug, name }));

  return (
    <>
      {/* CategoryNav reads the URL; on request-time URLs the un-highlighted fallback shows first. */}
      <Suspense fallback={<CategoryNavList categories={categories} pathname={null} />}>
        <CategoryNav categories={categories} />
      </Suspense>
      {children}
    </>
  );
}
