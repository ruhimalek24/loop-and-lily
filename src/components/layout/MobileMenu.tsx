"use client";
// Client Component: open/closed state, Escape key handling and page-scroll locking all need the browser.

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "@/store/create-persistent-store";
import type { Category } from "@/types/product";
import { isActivePath, mainNav } from "./navigation";

export default function MobileMenu({ categories }: { categories: Pick<Category, "slug" | "name">[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const hydrated = useHydrated();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const drawer = (
    <div className="lg:hidden">
      <div
        className={`fixed inset-0 z-50 bg-charcoal/30 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={close}
        aria-hidden="true"
      />
      <nav
        id="mobile-menu"
        aria-label="Mobile"
        inert={!open}
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(22rem,88vw)] flex-col overflow-y-auto bg-cream px-6 pt-5 pb-8 shadow-lift transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between">
          <p className="font-display text-xl font-semibold tracking-[0.14em]">LOOP &amp; LILY</p>
          <button type="button" onClick={close} aria-label="Close menu" className="flex size-11 items-center justify-center rounded-full hover:bg-charcoal/6">
            <X size={22} strokeWidth={1.6} />
          </button>
        </div>

        <ul className="mt-8 flex flex-col">
          {mainNav.map((item) => (
            <li key={item.href} className="border-b border-cocoa/12">
              <Link
                href={item.href}
                onClick={close}
                aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                className="block py-4 font-display text-2xl text-charcoal aria-[current=page]:text-rose-deep"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <p className="eyebrow mt-10">All categories</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link href={`/categories/${category.slug}`} onClick={close} className="inline-block rounded-full bg-white px-4 py-2 text-sm text-cocoa shadow-soft">
                {category.name}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex gap-3 pt-10 text-sm">
          <Link href="/wishlist" onClick={close} className="flex-1 rounded-full border border-charcoal/20 py-3 text-center">
            Wishlist
          </Link>
          <Link href="/cart" onClick={close} className="flex-1 rounded-full bg-charcoal py-3 text-center text-cream">
            Cart
          </Link>
        </div>
      </nav>
    </div>
  );

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="flex size-11 items-center justify-center rounded-full text-charcoal transition hover:bg-charcoal/6"
      >
        <Menu size={22} strokeWidth={1.6} />
      </button>

      {/*
        The drawer is rendered into <body> through a portal. The header uses `backdrop-filter`, which makes it
        the containing block for `position: fixed` children, so a drawer left inside the header would be
        clipped to the header's height. `document` only exists in the browser, so we wait until hydrated.
      */}
      {hydrated && createPortal(drawer, document.body)}
    </div>
  );
}
