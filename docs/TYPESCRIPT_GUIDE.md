# TypeScript guide – with examples from Loop & Lily

TypeScript adds **types** to JavaScript. You describe the shape of your data once, and the editor and
compiler check every use of it. Typos, missing fields and wrong values become errors before the app runs.
Every example below is real code from this project. The file is named so you can open it.

Check the whole project with:

```bash
npm run type-check      # runs tsc --noEmit
```

---

## 1. Type aliases (`type`)

A type alias gives a name to any type, simple or complex.

```ts
// src/types/product.ts
export type Rupees = number;                  // documents what the number means
export type CategorySlug = "bags" | "flowers" | "plushies" | "accessories" | "home-decor";
```

```ts
// src/types/store.ts
export type WishlistState = string[];         // the wishlist is a list of product slugs
```

```ts
// src/types/contact.ts – a type built from other types
export type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;
// = { name?: string; email?: string; topic?: string; message?: string }
```

**When to use:** unions, function types, and names for combinations of other types.

---

## 2. Interfaces (`interface`)

An interface describes the shape of an object: which properties it has, and their types.

```ts
// src/types/product.ts
export interface Product {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;      // must be one of the five category slugs
  price: Rupees;
  compareAtPrice?: Rupees;     // `?` = optional (only on discounted items)
  details: string[];
  rating: number;
  availability: Availability;
  badges: ProductBadge[];
  image: ProductImage;
  // …
}
```

Interfaces can **extend** other interfaces:

```ts
// src/types/store.ts
export interface CartItem {   // what we save in localStorage
  slug: string;
  quantity: number;
}

export interface CartLine extends CartItem {   // everything in CartItem, plus:
  product: Product;
  lineTotal: number;
}
```

**Typed component props** are interfaces too:

```tsx
// src/components/product/ProductCard.tsx
interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export default function ProductCard({ product, priority }: ProductCardProps) { … }
```

Now `<ProductCard product={42} />` or a missing `product` prop is a compile error.

**Typed data:** the demo data is checked against these interfaces. `products: Product[]` in
`src/data/products.ts` means every product must have every required field. Writing
`category: "socks"` would fail to compile.

---

## 3. Union types (`A | B`)

A union means "one of these". With string literals it lists the only allowed values.

```ts
// src/types/product.ts
export type Availability = "in-stock" | "low-stock" | "made-to-order" | "sold-out";
export type SortOption = "featured" | "newest" | "price-asc" | "price-desc" | "rating";
```

```ts
// src/components/ui/Button.tsx
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
// <Button variant="danger"> → error: "danger" is not assignable to ButtonVariant
```

`Record<Union, …>` forces you to handle **every** member. If you add a new sort option, this object fails to
compile until you write its comparator:

```ts
// src/lib/catalog.ts
const comparators: Record<SortOption, ProductComparator> = {
  featured: …, newest: …, "price-asc": …, "price-desc": …, rating: …,
};
```

### Discriminated unions

Each member has a shared "tag" field (`kind`, `status`). Checking the tag tells TypeScript which other
fields exist:

```ts
// src/types/product.ts
export type ProductImage =
  | { kind: "illustration"; motif: ArtMotif; palette: ArtPalette }
  | { kind: "photo"; src: string; alt: string };
```

```tsx
// src/components/product/ProductImage.tsx
switch (image.kind) {
  case "illustration":
    return <ProductArt motif={image.motif} palette={image.palette} … />; // image.src would be an error here
  case "photo":
    return <Image src={image.src} alt={image.alt} … />;
  default: {
    const unhandled: never = image;   // fails to compile if a new `kind` is added but not handled
    return unhandled;
  }
}
```

```ts
// src/types/contact.ts – the contact form's states
export type ContactFormState =
  | { status: "idle" }
  | { status: "error"; message: string; errors: ContactFormErrors; values: ContactFormValues }
  | { status: "success"; message: string };
```

### Narrowing with type guards

A type guard is a function returning `value is SomeType`. After it returns true, TypeScript treats the
value as that narrower type:

```ts
// src/lib/catalog.ts
export function isCategorySlug(value: string): value is CategorySlug {
  return categories.some((category) => category.slug === value);
}

// src/components/catalog/ShopCatalog.tsx
const category: CategorySlug | "all" = isCategorySlug(categoryParam) ? categoryParam : "all";
```

This is how untrusted input (URL params, localStorage, form data) becomes trusted, typed data.

---

## 4. Function typing

Type each parameter and the return value:

```ts
// src/lib/format.ts
export const formatPrice = (amount: number): string => rupees.format(amount);
```

```ts
// src/lib/catalog.ts – the return type says "may be missing", so callers must handle undefined
export function getProductBySlug(slug: string): Product | undefined { … }
```

Optional and default parameters:

```ts
export function getFeaturedProducts(limit = 4): Product[] { … }          // limit is inferred as number
export function addToCart(slug: string, quantity = 1): void { … }        // void = returns nothing
```

A **function type** describes the shape of a function so it can be stored or passed around:

```ts
// src/lib/catalog.ts
type ProductComparator = (a: Product, b: Product) => number;
```

Functions as **props** (callbacks):

```tsx
// src/components/cart/QuantityControl.tsx
interface QuantityControlProps {
  value: number;
  onChange: (quantity: number) => void;   // the parent decides what to do with the new value
  label: string;
}
```

**Async** functions return a `Promise`:

```ts
// src/app/contact/actions.ts
export async function sendContactMessage(_previous: ContactFormState, formData: FormData): Promise<ContactFormState> { … }
```

**Generics** let one function work with many types while keeping them checked:

```ts
// src/store/create-persistent-store.ts
export function createPersistentStore<T>(storageKey: string, initialValue: T, isValid: (value: unknown) => value is T): PersistentStore<T>

const cartStore = createPersistentStore<CartItem[]>("loop-and-lily:cart", [], isCart);   // T = CartItem[]
```

---

## 5. Typed cart and wishlist state

```ts
CartItem[]          // saved cart: [{ slug: "lily-market-tote", quantity: 2 }]
CartSummary         // { lines: CartLine[]; itemCount: number; subtotal: number }
WishlistState       // ["clover-the-bunny", "sage-bucket-hat"]
```

Data read from `localStorage` starts as `unknown` (it could be anything). A type guard checks it before use:

```ts
// src/store/cart.ts
const isCart = (value: unknown): value is CartItem[] => Array.isArray(value) && value.every(isCartItem);
```

---

## 6. Next.js-specific types

```tsx
// Page props helper generated by Next.js from your folder structure:
export default function ProductPage({ params }: PageProps<"/products/[slug]">) { … }
// params: Promise<{ slug: string }>

export default function RootLayout({ children }: LayoutProps<"/">) { … }

export const metadata: Metadata = { title: "Shop" };
```

## 7. Avoiding `any`

The project contains **no `any`**. Where a value's type really is unknown (`JSON.parse`, `FormData`,
`localStorage`), it is typed as `unknown` and narrowed with a type guard. Unlike `any`, `unknown` forces you
to check before using it.

## Quick reference

| Concept | Syntax | Example file |
| ------- | ------ | ------------ |
| Type alias | `type Rupees = number` | `types/product.ts` |
| Interface | `interface Product { … }` | `types/product.ts` |
| Extending | `interface CartLine extends CartItem` | `types/store.ts` |
| Optional property | `compareAtPrice?: Rupees` | `types/product.ts` |
| Union | `"in-stock" \| "sold-out"` | `types/product.ts` |
| Discriminated union | `{ kind: "photo"; … } \| { kind: "illustration"; … }` | `types/product.ts` |
| Type guard | `(v: string): v is CategorySlug` | `lib/catalog.ts` |
| Function type | `(a: Product, b: Product) => number` | `lib/catalog.ts` |
| Typed props | `function Card({ product }: ProductCardProps)` | `components/product/ProductCard.tsx` |
| Generic | `createPersistentStore<T>(…)` | `store/create-persistent-store.ts` |
| Utility types | `Partial`, `Record`, `Pick`, `keyof` | `types/contact.ts`, `components/catalog/*` |
