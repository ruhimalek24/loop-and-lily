import { ArrowRight } from "lucide-react";
import ProductArt from "@/components/product/ProductArt";
import { ButtonLink } from "@/components/ui/Button";
import { backdrop, palette, yarn } from "@/data/palettes";

/*
 * Root not-found.tsx: shown for any URL that matches no route (e.g. /hello), inside the root layout,
 * so the header and footer stay visible. Product and category pages have their own, more specific ones.
 */
export default function NotFound() {
  return (
    <section className="container-page grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-[var(--radius-arch)] shadow-lift" aria-hidden="true">
        <ProductArt motif="octopus" palette={palette(yarn.sky, yarn.cocoa, backdrop.sky)} className="aspect-[4/5] w-full" />
      </div>
      <div>
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-4 font-display text-5xl leading-[1] font-medium text-charcoal md:text-7xl">
          This page has <span className="text-rose-deep italic">unravelled.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg text-cocoa">
          We looked in every basket, but the page you&rsquo;re after doesn&rsquo;t exist. It may have moved, or the link
          may be mistyped.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href="/shop" icon={<ArrowRight size={16} />}>
            Visit the shop
          </ButtonLink>
          <ButtonLink href="/" variant="outline">
            Back home
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
