"use client";
// Client Component only because it needs the current URL (usePathname) to highlight the active link.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePath, mainNav } from "./navigation";

export default function NavLinks() {
  return <NavLinkList pathname={usePathname()} />;
}

/**
 * The links themselves. `pathname: null` (no active link) is used as the <Suspense> fallback in Header
 * on pages whose URL is only known at request time (e.g. /admin/products/[id]/edit).
 */
export function NavLinkList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="hidden items-center gap-7 lg:flex">
      {mainNav.map((item) => {
        const active = pathname !== null && isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative py-2 text-[0.8rem] tracking-[0.14em] uppercase transition after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-charcoal after:transition-transform after:duration-300 hover:text-charcoal ${
                active ? "text-charcoal after:scale-x-100" : "text-cocoa after:scale-x-0 hover:after:scale-x-100"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
