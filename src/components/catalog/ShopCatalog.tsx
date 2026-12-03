"use client";
/*
 * Client Component: the search box, category chips and sort menu.
 * Since Day 15 it no longer filters in the browser. It writes the choice to the URL (?q=…&category=…&sort=…),
 * Next.js re-renders the server part of /shop, and PostgreSQL does the search, filter and sort.
 * The results (rendered on the server) arrive as `children` and are dimmed while the new ones load.
 * The URL still makes every filtered view bookmarkable and shareable.
 */

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { MAX_SEARCH_LENGTH, parseProductQuery, sortLabels } from "@/lib/catalog-options";
import type { Category } from "@/types/product";

interface ShopCatalogProps {
  categories: Pick<Category, "slug" | "name">[];
  children: React.ReactNode;
}

const SEARCH_DELAY_MS = 300;

export default function ShopCatalog({ categories, children }: ShopCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Invalid category / sort values fall back to the defaults (same parser the server uses).
  const query = parseProductQuery({ q: searchParams.get("q"), category: searchParams.get("category"), sort: searchParams.get("sort") });
  // The search text lives in local state so typing stays instant; it reaches the URL after a short pause.
  const [search, setSearch] = useState(query.search);
  // Keep the box in sync when the URL's search changes for another reason (back button, a "Clear filters"
  // link), but not when the change is the one this component just wrote. React's "adjust state when a
  // prop changes" pattern: https://react.dev/learn/you-might-not-need-an-effect
  const [seenSearch, setSeenSearch] = useState(query.search);
  const [writtenSearch, setWrittenSearch] = useState(query.search);
  if (query.search !== seenSearch) {
    setSeenSearch(query.search);
    if (query.search !== writtenSearch) {
      setSearch(query.search);
      setWrittenSearch(query.search);
    }
  }
  const hasFilters = Boolean(query.search) || query.category !== "all";

  /** Updates one query parameter, keeping the others. Defaults are removed to keep URLs short. */
  const setParam = (key: "q" | "category" | "sort", value: string, defaultValue: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value && value !== defaultValue) next.set(key, value);
    else next.delete(key);
    const url = next.size > 0 ? `${pathname}?${next.toString()}` : pathname;
    startTransition(() => router.replace(url, { scroll: false }));
  };

  // Debounce: query the database once the user stops typing, not on every key press.
  useEffect(() => {
    const term = search.trim();
    if (term === query.search) return;
    const timer = setTimeout(() => {
      setWrittenSearch(term);
      setParam("q", term, "");
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when the typed text changes
  }, [search]);

  const clearFilters = () => {
    setSearch("");
    setWrittenSearch("");
    startTransition(() => router.replace(query.sort === "featured" ? pathname : `${pathname}?sort=${query.sort}`, { scroll: false }));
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
              maxLength={MAX_SEARCH_LENGTH}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search bags, bouquets, bears…"
              className="input-field rounded-full! pl-11"
            />
          </label>
          <label className="flex items-center gap-3 md:w-64">
            <span className="shrink-0 text-xs tracking-[0.14em] text-cocoa uppercase">Sort</span>
            <select value={query.sort} onChange={(event) => setParam("sort", event.target.value, "featured")} className="input-field rounded-full! py-2.5!">
              {Object.entries(sortLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          {[{ slug: "all", name: "All" }, ...categories].map((item) => {
            const active = query.category === item.slug;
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
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} icon={<X size={14} />} className="ml-auto">
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <div aria-busy={isPending} className={`mt-8 transition-opacity duration-200 ${isPending ? "opacity-50" : "opacity-100"}`}>
        {children}
      </div>
    </div>
  );
}
