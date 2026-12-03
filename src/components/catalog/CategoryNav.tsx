"use client";
// Client Component only for usePathname (to highlight the current category).

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Category } from "@/types/product";

interface CategoryNavProps {
  /** Data is passed in from the Server Component layout, so this component never imports the catalogue itself. */
  categories: Pick<Category, "slug" | "name">[];
}

export default function CategoryNav({ categories }: CategoryNavProps) {
  return <CategoryNavList categories={categories} pathname={usePathname()} />;
}

/**
 * The bar itself. `pathname: null` (nothing highlighted) is the <Suspense> fallback in the catalog layout,
 * used on pages whose URL is only known at request time (e.g. a product the admin created after the build).
 */
export function CategoryNavList({ categories, pathname }: CategoryNavProps & { pathname: string | null }) {
  const links = [{ href: "/shop", label: "All pieces" }, ...categories.map((c) => ({ href: `/categories/${c.slug}`, label: c.name }))];

  return (
    <nav aria-label="Categories" className="border-b border-cocoa/10 bg-cream">
      <ul className="container-page flex gap-2 overflow-x-auto py-3 [scrollbar-width:none]">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-block rounded-full px-4 py-2 text-xs tracking-[0.12em] uppercase transition ${
                  active ? "bg-charcoal text-cream" : "text-cocoa hover:bg-cocoa/8 hover:text-charcoal"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
