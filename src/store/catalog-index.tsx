"use client";
/**
 * Gives Client Components (cart, wishlist, header counts) the current catalogue.
 * The root layout reads the products from the database on the server and passes them in once;
 * before Day 15 these components imported the local product array directly.
 */
import { createContext, useContext, useMemo } from "react";
import type { ProductSummary } from "@/types/product";

type ProductIndex = ReadonlyMap<string, ProductSummary>;

const CatalogContext = createContext<ProductIndex>(new Map());

export function CatalogProvider({ products, children }: { products: ProductSummary[]; children: React.ReactNode }) {
  const index = useMemo<ProductIndex>(() => new Map(products.map((product) => [product.slug, product])), [products]);
  return <CatalogContext value={index}>{children}</CatalogContext>;
}

/** Look up products by slug. Unknown (e.g. deleted) slugs return `undefined`. */
export const useProductIndex = (): ProductIndex => useContext(CatalogContext);
