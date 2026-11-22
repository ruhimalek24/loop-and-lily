import { ArrowRight, Leaf, Recycle, Ruler, Scissors } from "lucide-react";
import type { Metadata } from "next";
import ProductArt from "@/components/product/ProductArt";
import { ButtonLink } from "@/components/ui/Button";
import { backdrop, palette, yarn } from "@/data/palettes";

export const metadata: Metadata = {
  title: "Our story",
  description: "How Loop & Lily makes every crochet piece by hand, slowly and with care.",
};

const craft = [
  { icon: Scissors, title: "One maker, one piece", text: "Each item is made start to finish by a single maker, who signs its care tag." },
  { icon: Ruler, title: "Counted, not guessed", text: "We test every pattern dozens of times so the shapes stay true, round after round." },
  { icon: Leaf, title: "Kind materials", text: "Breathable cotton, bamboo blends and safety-certified fillings for our plushies." },
  { icon: Recycle, title: "Nothing wasted", text: "Leftover yarn becomes keychains, flower buds and the stuffing for our pouches." },
];

const timeline = [
  { year: "2021", text: "A single crochet hook, a basket of leftover cotton and a first market tote." },
  { year: "2023", text: "Our tulips go viral at a local craft fair, and we open the first online shop." },
  { year: "2025", text: "The studio grows to a small team of makers, still making everything by hand." },
  { year: "Today", text: "Over 2,400 pieces made and gift-wrapped, one stitch at a time." },
];

export default function AboutPage() {
  return (
    <>
      <section className="container-page grid items-center gap-12 py-14 md:py-20 lg:grid-cols-2 lg:gap-20">
        <div className="animate-fade-up">
          <p className="eyebrow">Our story</p>
          <h1 className="mt-5 font-display text-5xl leading-[1] font-medium text-charcoal md:text-7xl">
            Made slowly, <span className="text-rose-deep italic">on purpose.</span>
          </h1>
          <p className="mt-7 max-w-lg text-lg leading-relaxed text-cocoa">
            Loop &amp; Lily is a small crochet studio built on a simple idea: things made by hand, with time and care, are
            things you keep. Every bag, bloom and bear is worked stitch by stitch. No machines, no mass production.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4" aria-hidden="true">
          <div className="mt-12 aspect-[4/5] overflow-hidden rounded-[var(--radius-arch)] shadow-lift">
            <ProductArt motif="round-bag" palette={palette(yarn.sage, yarn.cream, backdrop.sage)} className="size-full" />
          </div>
          <div className="aspect-[4/5] overflow-hidden rounded-[var(--radius-arch)] shadow-lift">
            <ProductArt motif="bunny" palette={palette(yarn.blush, yarn.rose, backdrop.blush)} className="size-full" />
          </div>
        </div>
      </section>

      <section className="bg-charcoal text-cream">
        <div className="container-page py-20 md:py-24">
          <p className="eyebrow text-rose!">Craftsmanship</p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl leading-tight font-medium md:text-5xl">What &ldquo;handmade&rdquo; means here</h2>
          <ul className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {craft.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon size={26} strokeWidth={1.4} className="text-rose" aria-hidden="true" />
                <h3 className="mt-5 font-display text-2xl font-medium">{title}</h3>
                <p className="mt-2 leading-relaxed text-cream/70">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page grid gap-14 py-20 md:py-28 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="eyebrow">How we grew</p>
          <h2 className="mt-4 font-display text-4xl leading-tight font-medium text-charcoal md:text-5xl">From one hook to a little studio</h2>
          <div className="mt-10 aspect-[4/3] overflow-hidden rounded-[2rem] shadow-soft" aria-hidden="true">
            <ProductArt motif="basket" palette={palette(yarn.oat, yarn.moss, backdrop.butter)} className="size-full" />
          </div>
        </div>
        <ol className="relative space-y-10 border-l border-rose/60 pl-8 lg:mt-24">
          {timeline.map((item) => (
            <li key={item.year} className="relative">
              <span className="absolute top-1.5 -left-[2.4rem] size-3.5 rounded-full border-2 border-cream bg-rose-deep" aria-hidden="true" />
              <p className="font-display text-3xl font-semibold text-rose-deep">{item.year}</p>
              <p className="mt-2 max-w-md text-lg leading-relaxed text-cocoa">{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page">
        <div className="rounded-[2.5rem] bg-rose-soft/70 px-8 py-14 text-center md:py-20">
          <h2 className="mx-auto max-w-2xl font-display text-4xl leading-tight font-medium text-charcoal md:text-5xl">
            Find a piece that was made just for keeping.
          </h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/shop" icon={<ArrowRight size={16} />}>
              Shop the collection
            </ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              Ask about custom orders
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
