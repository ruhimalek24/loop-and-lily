import { ArrowRight, Sparkles } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import ProductArt from "@/components/product/ProductArt";
import { backdrop, palette, yarn } from "@/data/palettes";

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Soft background shapes */}
      <div aria-hidden="true" className="absolute -top-40 -right-40 size-[38rem] rounded-full bg-rose-soft/70 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-sage-soft/80 blur-3xl" />

      <div className="container-page relative grid items-center gap-14 py-14 md:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:py-24">
        <div className="animate-fade-up">
          <p className="eyebrow flex items-center gap-2">
            <Sparkles size={14} aria-hidden="true" /> Handmade crochet studio
          </p>
          <h1 className="mt-6 font-display text-[3.2rem] leading-[1.02] font-medium tracking-tight text-charcoal sm:text-7xl xl:text-[5.6rem]">
            Slow-made pieces, <span className="text-rose-deep italic">looped</span> with love.
          </h1>
          <p className="mt-7 max-w-lg text-lg leading-relaxed text-cocoa">
            Crochet bags, everlasting bouquets and cuddly friends, each one hooked by hand in small batches from soft,
            natural cotton.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/shop" size="lg" icon={<ArrowRight size={18} />}>
              Shop the collection
            </ButtonLink>
            <ButtonLink href="/about" size="lg" variant="outline">
              Our story
            </ButtonLink>
          </div>

          <dl className="mt-14 grid max-w-md grid-cols-3 gap-6 border-t border-cocoa/15 pt-8">
            {[
              ["4.9★", "Average rating"],
              ["2,400+", "Pieces made"],
              ["100%", "Made by hand"],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-3xl font-semibold text-charcoal">{value}</dd>
                <dd className="mt-1 text-xs tracking-wide text-cocoa">{label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Editorial collage of product "photographs" */}
        <div className="relative mx-auto aspect-[5/6] w-full max-w-[34rem]" aria-hidden="true">
          <div className="absolute top-0 left-[8%] h-[82%] w-[62%] overflow-hidden rounded-[var(--radius-arch)] shadow-lift">
            <ProductArt motif="bouquet" palette={palette(yarn.blush, yarn.sage, backdrop.sage)} className="size-full" />
          </div>
          <div className="absolute right-0 bottom-[6%] h-[50%] w-[44%] animate-float overflow-hidden rounded-[2rem] border-[6px] border-cream shadow-lift">
            <ProductArt motif="bear" palette={palette(yarn.oat, yarn.cocoa, backdrop.oat)} className="size-full" />
          </div>
          <div className="absolute top-[6%] right-[4%] size-[26%] overflow-hidden rounded-full border-[5px] border-cream shadow-soft [animation-delay:1.5s] animate-float">
            <ProductArt motif="sunflower" palette={palette(yarn.butter, yarn.cocoa, backdrop.butter)} className="size-full" />
          </div>
          <div className="absolute bottom-0 left-0 rounded-2xl bg-cream/95 px-5 py-4 shadow-lift backdrop-blur">
            <p className="font-display text-2xl leading-none font-semibold text-charcoal">14 hours</p>
            <p className="mt-1 text-xs tracking-wide text-cocoa">of hand-crochet in every tote</p>
          </div>
        </div>
      </div>
    </section>
  );
}
