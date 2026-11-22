import Link from "next/link";
import { getCategoryBySlug } from "@/lib/catalog";
import { availabilityInfo } from "@/lib/format";
import type { Product, ProductBadge } from "@/types/product";
import Badge, { type BadgeTone } from "../ui/Badge";
import Price from "../ui/Price";
import Rating from "../ui/Rating";
import ProductImage from "./ProductImage";
import QuickAddButton from "./QuickAddButton";
import WishlistButton from "./WishlistButton";

const badgeStyles: Record<ProductBadge, { label: string; tone: BadgeTone }> = {
  bestseller: { label: "Bestseller", tone: "cream" },
  new: { label: "New", tone: "rose" },
  limited: { label: "Limited", tone: "cocoa" },
};

interface ProductCardProps {
  product: Product;
  /** Eager-load the image for cards visible above the fold. */
  priority?: boolean;
}

/**
 * The product card used on every listing.
 * It has no "use client": it is rendered as plain HTML, and only the two small interactive
 * buttons inside it (WishlistButton, QuickAddButton) are Client Components.
 */
export default function ProductCard({ product, priority }: ProductCardProps) {
  const category = getCategoryBySlug(product.category);
  const soldOut = product.availability === "sold-out";
  const stock = availabilityInfo[product.availability];

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-cream-deep">
        <ProductImage
          image={product.image}
          label={product.name}
          priority={priority}
          className={`transition duration-700 ease-out group-hover:scale-[1.05] ${soldOut ? "opacity-60 grayscale-[35%]" : ""}`}
        />

        {/* z-10 keeps the buttons above the card-wide link overlay (see the product name link below). */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between">
          <div className="flex flex-wrap gap-1.5">
            {soldOut ? (
              <Badge tone="muted">Sold out</Badge>
            ) : (
              product.badges.map((badge) => (
                <Badge key={badge} tone={badgeStyles[badge].tone}>
                  {badgeStyles[badge].label}
                </Badge>
              ))
            )}
          </div>
          <div className="pointer-events-auto">
            <WishlistButton slug={product.slug} productName={product.name} />
          </div>
        </div>

        {/* Slides up on hover on devices with a mouse; always visible on touch screens. */}
        <div className="absolute inset-x-3 bottom-3 z-10 transition duration-300 ease-out [@media(hover:hover)]:translate-y-3 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:translate-y-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:opacity-100">
          <QuickAddButton slug={product.slug} productName={product.name} disabled={soldOut} />
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-1.5 px-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.68rem] tracking-[0.18em] text-cocoa/80 uppercase">{category?.name}</p>
          {product.availability !== "in-stock" && !soldOut && <p className="text-[0.7rem] text-rose-deep">{stock.label}</p>}
        </div>
        <h3 className="font-display text-xl leading-tight font-medium text-charcoal">
          {/* The ::after overlay stretches this link over the whole card, so the image is clickable too. */}
          <Link href={`/products/${product.slug}`} className="transition after:absolute after:inset-0 after:content-[''] hover:text-cocoa">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <Price amount={product.price} compareAt={product.compareAtPrice} />
          <Rating value={product.rating} />
        </div>
      </div>
    </article>
  );
}
