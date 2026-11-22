/** Navigation data shared by the desktop header, the mobile menu and the footer. */
export interface NavItem {
  href: string;
  label: string;
}

export const mainNav: NavItem[] = [
  { href: "/shop", label: "Shop all" },
  { href: "/categories/bags", label: "Bags" },
  { href: "/categories/flowers", label: "Flowers" },
  { href: "/categories/plushies", label: "Plushies" },
  { href: "/about", label: "Our story" },
  { href: "/contact", label: "Contact" },
];

/** Typed helper: is this link the current page (or a parent of it)? */
export const isActivePath = (pathname: string, href: string): boolean => pathname === href || pathname.startsWith(`${href}/`);
