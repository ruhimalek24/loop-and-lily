import type { ProductSummary } from "@/types/product";
import ProductCard from "./ProductCard";

interface ProductGridProps {
  products: ProductSummary[];
  /** How many of the first cards should load their image eagerly. */
  priorityCount?: number;
}

export default function ProductGrid({ products, priorityCount = 0 }: ProductGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4 lg:gap-y-14">
      {products.map((product, index) => (
        <li key={product.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
          <ProductCard product={product} priority={index < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
