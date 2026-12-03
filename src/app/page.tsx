import { ArrowRight } from "lucide-react";
import BrandStory from "@/components/home/BrandStory";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import CustomOrderBanner from "@/components/home/CustomOrderBanner";
import Hero from "@/components/home/Hero";
import ValueStrip from "@/components/home/ValueStrip";
import ProductGrid from "@/components/product/ProductGrid";
import { ButtonLink } from "@/components/ui/Button";
import SectionHeading from "@/components/ui/SectionHeading";
import { getFeaturedProducts, getNewArrivals } from "@/lib/catalog";

/*
 * app/page.tsx → the "/" route.
 * A Server Component (the default): it reads the catalogue from PostgreSQL (cached) and sends finished HTML.
 * No data has to be fetched from the browser.
 */
export default async function HomePage() {
  const [featured, newArrivals] = await Promise.all([getFeaturedProducts(4), getNewArrivals(4)]);

  return (
    <>
      <Hero />
      <ValueStrip />
      <CategoryShowcase />

      <section className="container-page pb-20 md:pb-28">
        <SectionHeading
          eyebrow="Most loved"
          title="Featured pieces"
          description="The pieces our customers come back for, again and again."
          action={
            <ButtonLink href="/shop" variant="ghost" icon={<ArrowRight size={16} />}>
              View all
            </ButtonLink>
          }
        />
        <div className="mt-12">
          <ProductGrid products={featured} priorityCount={4} />
        </div>
      </section>

      <BrandStory />

      <section className="container-page py-20 md:py-28">
        <SectionHeading
          eyebrow="Fresh off the hook"
          title="New arrivals"
          description="Just finished in the studio and ready for their new homes."
          action={
            <ButtonLink href="/shop?sort=newest" variant="ghost" icon={<ArrowRight size={16} />}>
              Shop new
            </ButtonLink>
          }
        />
        <div className="mt-12">
          <ProductGrid products={newArrivals} />
        </div>
      </section>

      <CustomOrderBanner />
    </>
  );
}
