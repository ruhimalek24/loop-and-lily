/**
 * Shared product and category types.
 * Everything that displays a product (pages, cards, cart) is type-checked against these definitions.
 */

/* ---------- Type aliases + union types ---------- */

/** Every category slug the store supports. A union means only these exact strings are allowed. */
export type CategorySlug = "bags" | "flowers" | "plushies" | "accessories" | "home-decor";

/** Stock status of a handmade item. */
export type Availability = "in-stock" | "low-stock" | "made-to-order" | "sold-out";

/** Small labels shown on product cards. */
export type ProductBadge = "bestseller" | "new" | "limited";

/** Price in Indian rupees (a type alias that documents what the number means). */
export type Rupees = number;

/** Illustration subjects that `ProductArt` knows how to draw. */
export type ArtMotif =
  | "tote"
  | "round-bag"
  | "clutch"
  | "tulips"
  | "bouquet"
  | "sunflower"
  | "bear"
  | "bunny"
  | "octopus"
  | "bucket-hat"
  | "scrunchies"
  | "coasters"
  | "basket"
  | "cushion";

/** Colours for one illustration: the yarn colour, a second yarn colour and the backdrop. */
export interface ArtPalette {
  yarn: string;
  accent: string;
  backdrop: string;
}

/**
 * Product imagery is a discriminated union: TypeScript knows which fields exist by checking `kind`.
 * The demo uses illustrations; a real photo can be added later without changing any component.
 */
export type ProductImage =
  | { kind: "illustration"; motif: ArtMotif; palette: ArtPalette }
  | { kind: "photo"; src: string; alt: string };

/* ---------- Interfaces ---------- */

/** A product as stored (the seed data in src/data/products.ts has exactly these fields). */
export interface ProductRecord {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  price: Rupees;
  /** Original price when the item is discounted. */
  compareAtPrice?: Rupees;
  shortDescription: string;
  description: string;
  details: string[];
  /** Average rating from 0 to 5. */
  rating: number;
  reviewCount: number;
  availability: Availability;
  badges: ProductBadge[];
  featured: boolean;
  /** ISO date (YYYY-MM-DD) used to sort "New arrivals". */
  addedOn: string;
  /** Hours of hand-crocheting per piece, shown on the product page. */
  makingHours: number;
  image: ProductImage;
}

/**
 * A product as the app reads it from the database: the record plus its category's display name and stock.
 * `availability` is what shoppers see: it is "sold-out" whenever stock is 0, whatever the admin's label says.
 */
export interface Product extends ProductRecord {
  categoryName: string;
  /** Units left (PostgreSQL column products.stock, never negative). */
  stock: number;
  /** The label the admin chose in the form (shown to shoppers while stock > 0). */
  availabilitySetting: Availability;
}

/**
 * The fields a product card, the cart and the wishlist need. The whole catalogue is sent to the browser
 * in this smaller shape (see CatalogProvider), so long descriptions are not shipped on every page.
 */
export type ProductSummary = Pick<
  Product,
  "id" | "slug" | "name" | "category" | "categoryName" | "price" | "compareAtPrice" | "rating" | "reviewCount" | "availability" | "badges" | "image" | "stock"
>;

export interface Category {
  slug: CategorySlug;
  name: string;
  tagline: string;
  description: string;
  image: ProductImage;
}

/** Sorting options offered on the shop page. */
export type SortOption = "featured" | "newest" | "price-asc" | "price-desc" | "rating";
