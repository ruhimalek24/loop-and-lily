import { Clock, HeartHandshake, Truck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductGrid from "@/components/product/ProductGrid";
import ProductImage from "@/components/product/ProductImage";
import AdminEditLink from "@/components/admin/AdminEditLink";
import PurchasePanel from "@/components/product/PurchasePanel";
import Badge from "@/components/ui/Badge";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Price from "@/components/ui/Price";
import Rating from "@/components/ui/Rating";
import SectionHeading from "@/components/ui/SectionHeading";
import { getAllProducts, getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { availabilityInfo } from "@/lib/format";

/*
 * DYNAMIC ROUTE: app/(catalog)/products/[slug]/page.tsx → /products/<anything>
 * The folder name in square brackets is a placeholder. For /products/lily-market-tote,
 * Next.js passes params = { slug: "lily-market-tote" }.
 */

/** Pre-builds one HTML page per product at build time, so product pages load instantly. */
export async function generateStaticParams() {
  const slugs = (await getAllProducts()).map((product) => ({ slug: product.slug }));
  // Cache Components needs at least one param at build time; an empty database gets a placeholder (→ 404).
  // Products created later by the admin are rendered on their first visit.
  return slugs.length > 0 ? slugs : [{ slug: "__placeholder__" }];
}

/** Gives each product page its own <title> and description. */
export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  return product ? { title: product.name, description: product.shortDescription } : { title: "Piece not found" };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  // `params` is a Promise. Reading it inside <Suspense> lets Next.js stream a skeleton immediately
  // for any slug that was not pre-built.
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

async function ProductDetail({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  // Unknown slug → render the nearest not-found.tsx (this folder's own one).
  if (!product) notFound();

  const related = await getRelatedProducts(product);
  const stock = availabilityInfo[product.availability];

  return (
    <>
      <div className="container-page py-8 md:py-12">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Shop", href: "/shop" },
            { label: product.categoryName, href: `/categories/${product.category}` },
            { label: product.name },
          ]}
        />

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-cream-deep shadow-soft lg:sticky lg:top-32 lg:self-start">
            <ProductImage image={product.image} label={product.name} priority sizes="(min-width: 1024px) 50vw, 100vw" />
          </div>

          <div className="animate-fade-up lg:py-6">
            <div className="flex flex-wrap gap-2">
              <Badge tone={stock.tone}>{stock.label}</Badge>
              {product.badges.includes("bestseller") && <Badge tone="cream">Bestseller</Badge>}
              {product.badges.includes("new") && <Badge tone="rose">New</Badge>}
            </div>
            {/* Only rendered for a logged-in admin (reads the admin cookie per request, so it streams in). */}
            <Suspense fallback={null}>
              <AdminEditLink productId={product.id} />
            </Suspense>
            <h1 className="mt-5 font-display text-5xl leading-[1] font-medium text-charcoal md:text-6xl">{product.name}</h1>
            <div className="mt-4">
              <Rating value={product.rating} count={product.reviewCount} size="md" />
            </div>
            <div className="mt-6">
              <Price amount={product.price} compareAt={product.compareAtPrice} size="lg" />
            </div>
            <p className="mt-6 text-lg leading-relaxed text-cocoa">{product.description}</p>

            <div className="mt-8">
              {/* The only Client Component on this page: quantity + add to cart + wishlist. */}
              <PurchasePanel slug={product.slug} name={product.name} availability={product.availability} stock={product.stock} />
            </div>

            <div className="mt-8 grid gap-3 rounded-[1.75rem] bg-white/70 p-5 sm:grid-cols-3">
              {[
                { icon: Clock, text: `${product.makingHours} hours to make by hand` },
                { icon: HeartHandshake, text: "Gift-wrapped with a handwritten note" },
                { icon: Truck, text: "Free shipping over ₹2,999" },
              ].map(({ icon: Icon, text }) => (
                <p key={text} className="flex items-start gap-2.5 text-sm text-cocoa">
                  <Icon size={17} className="mt-0.5 shrink-0 text-rose-deep" aria-hidden="true" />
                  {text}
                </p>
              ))}
            </div>

            <div className="mt-8 border-t border-cocoa/15 pt-8">
              <h2 className="eyebrow">Details &amp; care</h2>
              <ul className="mt-4 space-y-2.5">
                {product.details.map((detail) => (
                  <li key={detail} className="flex gap-3 text-charcoal/85">
                    <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-rose" aria-hidden="true" />
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-page mt-16">
          <SectionHeading eyebrow="You may also love" title={`More from ${product.categoryName}`} />
          <div className="mt-10">
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </>
  );
}

function ProductDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading product" className="container-page grid gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div className="skeleton aspect-[4/5] rounded-[2.5rem]!" />
      <div className="space-y-5 lg:py-6">
        <div className="skeleton h-6 w-28" />
        <div className="skeleton h-14 w-4/5" />
        <div className="skeleton h-5 w-40" />
        <div className="skeleton h-9 w-32" />
        <div className="skeleton h-28 w-full" />
        <div className="skeleton h-13 w-full rounded-full!" />
      </div>
    </div>
  );
}
