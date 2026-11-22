import HeaderActions from "./HeaderActions";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import NavLinks from "./NavLinks";

/**
 * Server Component: the header's structure never changes, so it is rendered on the server.
 * The interactive parts are small Client Components placed inside it, keeping the browser bundle small.
 */
export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-cocoa/10 bg-cream/85 backdrop-blur-md">
      <div className="bg-charcoal py-2 text-center text-[0.7rem] tracking-[0.2em] text-cream/90 uppercase">
        <span className="hidden sm:inline">Handmade to order · Gift-wrapped with care · </span>Free shipping over ₹2,999
      </div>
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <MobileMenu />
          <Logo />
        </div>
        <NavLinks />
        <HeaderActions />
      </div>
    </header>
  );
}
