import ProductGridSkeleton from "@/components/catalog/ProductGridSkeleton";

/*
 * loading.tsx – Next.js automatically wraps every page in this segment in <Suspense> with this as the fallback.
 * It shows instantly while a catalogue page is still rendering (e.g. on a slow connection).
 */
export default function CatalogLoading() {
  return (
    <div className="container-page py-14">
      <div className="skeleton h-3 w-32" />
      <div className="skeleton mt-4 h-12 w-72 max-w-full" />
      <div className="mt-12">
        <ProductGridSkeleton />
      </div>
    </div>
  );
}
