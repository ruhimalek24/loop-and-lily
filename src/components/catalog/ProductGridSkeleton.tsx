/** Placeholder cards shown while a product list is loading. */
export default function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading products" className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="skeleton aspect-[4/5] rounded-[1.75rem]!" />
          <div className="skeleton mt-4 h-3 w-1/3" />
          <div className="skeleton mt-3 h-5 w-3/4" />
          <div className="skeleton mt-3 h-4 w-1/4" />
        </div>
      ))}
    </div>
  );
}
