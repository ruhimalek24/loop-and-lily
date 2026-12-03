import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import ProductImage from "@/components/product/ProductImage";
import SectionHeading from "@/components/ui/SectionHeading";
import { getAllCategories, getCategoryProductCounts } from "@/lib/catalog";
import { pluralize } from "@/lib/format";

export default async function CategoryShowcase() {
  const [categories, counts] = await Promise.all([getAllCategories(), getCategoryProductCounts()]);

  return (
    <section id="categories" className="container-page scroll-mt-28 py-20 md:py-28">
      <SectionHeading
        eyebrow="Shop by category"
        title={
          <>
            Five ways to bring <span className="text-rose-deep italic">handmade</span> home
          </>
        }
        align="center"
      />
      <ul className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-5">
        {categories.map((category, index) => (
          <li key={category.slug} className={index === 4 ? "col-span-2 md:col-span-1" : ""}>
            <Link href={`/categories/${category.slug}`} className="group block">
              <div className={`relative overflow-hidden rounded-[var(--radius-arch)] bg-cream-deep shadow-soft transition duration-500 group-hover:-translate-y-1.5 group-hover:shadow-lift ${index === 4 ? "aspect-[8/5] md:aspect-[4/5]" : "aspect-[4/5]"}`}>
                <ProductImage image={category.image} label="" className="transition duration-700 group-hover:scale-105" />
                <span className="absolute right-3 bottom-3 flex size-10 items-center justify-center rounded-full bg-cream text-charcoal opacity-0 transition duration-300 group-hover:opacity-100">
                  <ArrowUpRight size={18} aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-4 text-center font-display text-xl font-medium text-charcoal">{category.name}</h3>
              <p className="mt-0.5 text-center text-xs tracking-wide text-cocoa">{pluralize(counts[category.slug] ?? 0, "piece")}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
