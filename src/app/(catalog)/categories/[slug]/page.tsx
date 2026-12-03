import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductGridSkeleton from "@/components/catalog/ProductGridSkeleton";
import ProductGrid from "@/components/product/ProductGrid";
import ProductImage from "@/components/product/ProductImage";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { getAllCategories, getCategoryBySlug, getProductsByCategory } from "@/lib/catalog";
import { pluralize } from "@/lib/format";

/*
 * DYNAMIC ROUTE: app/(catalog)/categories/[slug]/page.tsx → /categories/bags, /categories/flowers, …
 * The [slug] value is checked against the known category slugs; anything else shows not-found.tsx.
 */

export async function generateStaticParams() {
  const slugs = (await getAllCategories()).map((category) => ({ slug: category.slug }));
  // Cache Components needs at least one param at build time; an empty database gets a placeholder (→ 404).
  return slugs.length > 0 ? slugs : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  return category ? { title: category.name, description: category.description } : { title: "Category not found" };
}

export default function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  return (
    <Suspense fallback={<CategorySkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}

async function CategoryContent({ params }: Pick<PageProps<"/categories/[slug]">, "params">) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  // category.slug is typed as CategorySlug, so getProductsByCategory accepts it safely (sorted by "featured").
  const products = await getProductsByCategory(category.slug);

  return (
    <>
      <section className="container-page pt-8 md:pt-12">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Shop", href: "/shop" },
            { label: category.name },
          ]}
        />
        <div className="mt-8 grid items-center overflow-hidden rounded-[2.5rem] bg-white/70 shadow-soft md:grid-cols-[1.3fr_1fr]">
          <div className="animate-fade-up p-8 md:p-14">
            <p className="eyebrow">{category.tagline}</p>
            <h1 className="mt-4 font-display text-5xl leading-[1] font-medium text-charcoal md:text-6xl">{category.name}</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-cocoa">{category.description}</p>
            <p className="mt-6 text-sm tracking-wide text-cocoa/80">{pluralize(products.length, "handmade piece")}</p>
          </div>
          <div className="relative h-64 md:h-full md:min-h-80" aria-hidden="true">
            <ProductImage image={category.image} label="" className="absolute inset-0" />
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <ProductGrid products={products} priorityCount={4} />
        <div className="mt-14 flex justify-center">
          <ButtonLink href="/shop" variant="outline" icon={<ArrowRight size={16} />}>
            Browse all categories
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

function CategorySkeleton() {
  return (
    <div className="container-page py-12">
      <div className="skeleton h-56 rounded-[2.5rem]!" />
      <div className="mt-14">
        <ProductGridSkeleton count={4} />
      </div>
    </div>
  );
}
