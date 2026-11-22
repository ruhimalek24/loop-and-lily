import ProductArt from "@/components/product/ProductArt";
import { ButtonLink } from "@/components/ui/Button";
import { backdrop, palette, yarn } from "@/data/palettes";

const steps = [
  { number: "01", title: "Choose the yarn", text: "Soft cotton and recycled fibres in colours we dye-match by eye." },
  { number: "02", title: "Hook by hand", text: "Every round is counted and every seam stitched closed by hand." },
  { number: "03", title: "Wrap with care", text: "Each piece is checked, tagged, and wrapped with a handwritten note." },
];

export default function BrandStory() {
  return (
    <section className="bg-rose-soft/60">
      <div className="container-page grid items-center gap-14 py-20 md:py-28 lg:grid-cols-2 lg:gap-20">
        <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
          <div className="aspect-[4/5] overflow-hidden rounded-[2.5rem] shadow-lift">
            <ProductArt motif="tote" palette={palette(yarn.rose, yarn.cocoa, backdrop.blush)} className="size-full" />
          </div>
          <div className="absolute -right-4 -bottom-8 w-44 rotate-3 overflow-hidden rounded-[1.5rem] border-[6px] border-cream shadow-lift sm:-right-10 sm:w-52">
            <ProductArt motif="tulips" palette={palette(yarn.rose, yarn.sage, backdrop.sage)} className="aspect-[4/5] w-full" />
          </div>
        </div>

        <div>
          <p className="eyebrow">The Loop &amp; Lily way</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.05] font-medium text-charcoal md:text-6xl">
            Every stitch, <span className="italic">by hand.</span>
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-cocoa">
            Loop &amp; Lily began with one crochet hook and a basket of leftover cotton. Today our tiny studio still makes
            every piece the slow way, with no machines, no shortcuts and nothing mass-produced.
          </p>
          <ol className="mt-10 space-y-6">
            {steps.map((step) => (
              <li key={step.number} className="flex gap-5">
                <span className="font-display text-2xl font-semibold text-rose-deep">{step.number}</span>
                <div>
                  <h3 className="font-display text-xl font-semibold text-charcoal">{step.title}</h3>
                  <p className="mt-1 text-cocoa">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <ButtonLink href="/about" variant="outline" className="mt-10">
            Read our story
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
