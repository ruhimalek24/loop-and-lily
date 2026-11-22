"use client";
/*
 * Client Component: search-as-you-type, filter chips and the sort menu all respond instantly to the user.
 * The current search/filter/sort is also written to the URL (?q=…&category=…&sort=…), so a filtered
 * view can be bookmarked, shared or restored with the back button.
 */

import { Search, SearchX, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import ProductGrid from "@/components/product/ProductGrid";
import { Button } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { isCategorySlug, queryProducts, sortLabels } from "@/lib/catalog";
import { pluralize } from "@/lib/format";
import type { Category, CategorySlug, Product, SortOption } from "@/types/product";

interface ShopCatalogProps {
  products: Product[];
  categories: Pick<Category, "slug" | "name">[];
}

const isSortOption = (value: string | null): value is SortOption => value !== null && value in sortLabels;

export default function ShopCatalog({ products, categories }: ShopCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // The search text lives in local state so typing stays instant; it is copied into the URL on every change.
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  // Category and sort are read straight from the URL; invalid values fall back to the defaults.
  const categoryParam = searchParams.get("category") ?? "";
  const category: CategorySlug | "all" = isCategorySlug(categoryParam) ? categoryParam : "all";
  const sortParam = searchParams.get("sort");
  const sort: SortOption = isSortOption(sortParam) ? sortParam : "featured";

  const results = useMemo(() => queryProducts(products, { search, category, sort }), [products, search, category, sort]);
  const hasFilters = Boolean(search.trim()) || category !== "all";

  /** Updates one query parameter, keeping the others. Defaults are removed to keep URLs short. */
  const setParam = (key: "q" | "category" | "sort", value: string, defaultValue: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value && value !== defaultValue) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const clearFilters = () => {
    setSearch("");
    router.replace(sort === "featured" ? pathname : `${pathname}?sort=${sort}`, { scroll: false });
  };

  return (
    <div>
      <div className="flex flex-col gap-4 rounded-[1.75rem] border border-cocoa/10 bg-white/70 p-4 shadow-soft backdrop-blur md:p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search products</span>
            <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-cocoa/70" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setParam("q", event.target.value.trim(), "");
              }}
              placeholder="Search bags, bouquets, bears…"
              className="input-field rounded-full! pl-11"
            />
          </label>
          <label className="flex items-center gap-3 md:w-64">
            <span className="shrink-0 text-xs tracking-[0.14em] text-cocoa uppercase">Sort</span>
            <select value={sort} onChange={(event) => setParam("sort", event.target.value, "featured")} className="input-field rounded-full! py-2.5!">
              {Object.entries(sortLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {[{ slug: "all", name: "All" }, ...categories].map((item) => {
            const active = category === item.slug;
            return (
              <button
                key={item.slug}
                type="button"
                aria-pressed={active}
                onClick={() => setParam("category", item.slug, "all")}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  active ? "border-charcoal bg-charcoal text-cream" : "border-cocoa/20 text-cocoa hover:border-charcoal hover:text-charcoal"
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8 mb-6 flex items-center justify-between gap-4">
        <p className="text-sm text-cocoa" aria-live="polite">
          Showing {pluralize(results.length, "piece")}
          {search.trim() && (
            <>
              {" "}
              for <span className="font-medium text-charcoal">&ldquo;{search.trim()}&rdquo;</span>
            </>
          )}
        </p>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} icon={<X size={14} />}>
            Clear filters
          </Button>
        )}
      </div>

      {results.length > 0 ? (
        <ProductGrid products={results} priorityCount={4} />
      ) : (
        <EmptyState
          icon={SearchX}
          title="No pieces found"
          description="Nothing matches those filters. Try another word, or browse every category."
          action={<Button onClick={clearFilters}>Clear filters</Button>}
        />
      )}
    </div>
  );
}
