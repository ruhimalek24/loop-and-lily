import { ArrowRight } from "lucide-react";
import ProductArt from "@/components/product/ProductArt";
import { ButtonLink } from "@/components/ui/Button";
import { backdrop, palette, yarn } from "@/data/palettes";

export default function CustomOrderBanner() {
  return (
    <section className="container-page pb-4">
      <div className="relative grid overflow-hidden rounded-[2.5rem] bg-sage-soft md:grid-cols-[1.2fr_1fr]">
        <div className="relative z-10 p-10 md:p-16">
          <p className="eyebrow">Custom orders</p>
          <h2 className="mt-4 font-display text-4xl leading-tight font-medium text-charcoal md:text-5xl">
            Dreaming of a colour or a keepsake we don&rsquo;t make yet?
          </h2>
          <p className="mt-4 max-w-md text-cocoa">
            Wedding bouquets, name-tagged plushies and bags in your colours. Tell us your idea and we&rsquo;ll reply with
            a sketch and a quote.
          </p>
          <ButtonLink href="/contact" className="mt-8" icon={<ArrowRight size={16} />}>
            Start a custom order
          </ButtonLink>
        </div>
        <div className="relative hidden min-h-80 md:block" aria-hidden="true">
          <ProductArt motif="bunny" palette={palette(yarn.blush, yarn.rose, backdrop.sage)} className="absolute inset-0 size-full" />
        </div>
      </div>
    </section>
  );
}
