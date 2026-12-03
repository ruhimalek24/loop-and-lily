import { Mail, MapPin } from "lucide-react";
import Link from "next/link";
import { getAllCategories } from "@/lib/catalog";
import Logo from "./Logo";

export default async function Footer() {
  const categories = await getAllCategories();

  return (
    <footer className="mt-24 bg-charcoal text-cream/80">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="rounded-full bg-cream px-4 py-2 w-fit">
            <Logo />
          </div>
          <p className="mt-6 max-w-sm text-sm leading-relaxed">
            Slow-made crochet bags, blooms, plushies and home pieces, hooked one stitch at a time in our small studio.
          </p>
        </div>

        <div>
          <h2 className="eyebrow text-rose!">Shop</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link href={`/categories/${category.slug}`} className="transition hover:text-cream">
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="eyebrow text-rose!">Studio</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {[
              ["/about", "Our story"],
              ["/contact", "Custom orders"],
              ["/wishlist", "Wishlist"],
              ["/cart", "Cart"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="transition hover:text-cream">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="eyebrow text-rose!">Say hello</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li className="flex items-center gap-2">
              <Mail size={15} aria-hidden="true" /> hello@loopandlily.example
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={15} aria-hidden="true" /> Studio visits by appointment
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10">
        <p className="container-page py-6 text-xs text-cream/50">
          © 2026 Loop &amp; Lily. A demo storefront built for learning. No real orders or payments are processed.
        </p>
      </div>
    </footer>
  );
}
