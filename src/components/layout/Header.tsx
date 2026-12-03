import { Menu } from "lucide-react";
import { Suspense } from "react";
import AdminBar from "@/components/admin/AdminBar";
import { getAllCategories } from "@/lib/catalog";
import HeaderActions from "./HeaderActions";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import NavLinks, { NavLinkList } from "./NavLinks";

/**
 * Server Component: the header's structure never changes, so it is rendered on the server.
 * The interactive parts are small Client Components placed inside it, keeping the browser bundle small.
 * NavLinks and MobileMenu read the URL (usePathname). On static pages that is known at build time; on pages
 * with a request-time URL (the admin edit page) the <Suspense> fallbacks below are shown until it is known.
 */
export default async function Header() {
  const categories = (await getAllCategories()).map(({ slug, name }) => ({ slug, name }));

  return (
    <header className="sticky top-0 z-40 border-b border-cocoa/10 bg-cream/85 backdrop-blur-md">
      {/* Shown only to a logged-in admin. It reads the admin cookie per request, so it streams in later. */}
      <Suspense fallback={null}>
        <AdminBar />
      </Suspense>
      <div className="bg-charcoal py-2 text-center text-[0.7rem] tracking-[0.2em] text-cream/90 uppercase">
        <span className="hidden sm:inline">Handmade to order · Gift-wrapped with care · </span>Free shipping over ₹2,999
      </div>
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Suspense fallback={<MenuButtonPlaceholder />}>
            <MobileMenu categories={categories} />
          </Suspense>
          <Logo />
        </div>
        <Suspense fallback={<NavLinkList pathname={null} />}>
          <NavLinks />
        </Suspense>
        <HeaderActions />
      </div>
    </header>
  );
}

/** Looks like the mobile menu button while the real (interactive) one loads. */
function MenuButtonPlaceholder() {
  return (
    <div className="flex size-11 items-center justify-center text-charcoal lg:hidden" aria-hidden="true">
      <Menu size={22} strokeWidth={1.6} />
    </div>
  );
}
