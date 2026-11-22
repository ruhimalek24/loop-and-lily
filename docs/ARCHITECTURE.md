# Architecture – LOOP & LILY

This note explains how the app is organised, how URLs map to files, how data flows, and which components run
on the server versus in the browser.

## 1. Project structure

```
loop-and-lily/
├── docs/                         Learning documents (this file, TypeScript guide, setup, feature plan)
├── exercises/javascript/         Five runnable JavaScript exercises
├── public/                       Static files (none needed: product art is drawn in code)
└── src/
    ├── app/                      ROUTES: every folder here is a URL segment
    │   ├── layout.tsx            Root layout: <html>, fonts, header, footer (wraps EVERY page)
    │   ├── page.tsx              "/"  Home
    │   ├── globals.css           Tailwind + design tokens (colours, fonts, animations)
    │   ├── not-found.tsx         404 for unknown URLs
    │   ├── error.tsx             Error boundary (Client Component)
    │   ├── (catalog)/            Route GROUP: shares a layout, adds nothing to the URL
    │   │   ├── layout.tsx        Nested layout: category bar for shop/category/product pages
    │   │   ├── loading.tsx       Skeleton shown while a catalog page renders
    │   │   ├── shop/page.tsx                 "/shop"
    │   │   ├── categories/[slug]/page.tsx    "/categories/:slug"  (dynamic)
    │   │   ├── categories/[slug]/not-found.tsx
    │   │   ├── products/[slug]/page.tsx      "/products/:slug"    (dynamic)
    │   │   └── products/[slug]/not-found.tsx
    │   ├── wishlist/page.tsx     "/wishlist"
    │   ├── cart/page.tsx         "/cart"
    │   ├── about/page.tsx        "/about"
    │   └── contact/
    │       ├── page.tsx          "/contact"
    │       └── actions.ts        Server Action for the contact form ("use server")
    ├── components/               Reusable UI, grouped by feature
    │   ├── layout/               Header, Footer, Logo, NavLinks, HeaderActions, MobileMenu
    │   ├── home/                 Hero, ValueStrip, CategoryShowcase, BrandStory, CustomOrderBanner
    │   ├── catalog/              ShopCatalog, CategoryNav, ProductGridSkeleton
    │   ├── product/              ProductCard, ProductGrid, ProductImage, ProductArt, PurchasePanel,
    │   │                         WishlistButton, QuickAddButton
    │   ├── cart/                 CartView, QuantityControl
    │   ├── wishlist/             WishlistView
    │   ├── contact/              ContactSection, ContactForm
    │   └── ui/                   Button, Badge, Rating, Price, SectionHeading, EmptyState, Breadcrumbs
    ├── data/                     DATA SOURCE: products.ts, categories.ts, palettes.ts
    ├── lib/                      Logic: catalog.ts (data access), format.ts, contact-validation.ts
    ├── store/                    Client state: cart.ts, wishlist.ts, create-persistent-store.ts
    └── types/                    TypeScript types: product.ts, store.ts, contact.ts
```

**Rule of thumb:** `app/` decides *which page* is shown; `components/` decides *how it looks*; `lib/` and
`data/` decide *what data* it shows; `store/` holds *what the user has done* (cart, wishlist).

## 2. Routing: how folders become URLs

The App Router maps folders inside `src/app` to URL segments. A folder becomes a public route only once it
contains a `page.tsx`.

| File | URL | Notes |
| ---- | --- | ----- |
| `app/page.tsx` | `/` | Home |
| `app/(catalog)/shop/page.tsx` | `/shop` | `(catalog)` is in brackets, so it is **not** part of the URL |
| `app/(catalog)/products/[slug]/page.tsx` | `/products/lily-market-tote` | `[slug]` is a **dynamic segment** |
| `app/(catalog)/categories/[slug]/page.tsx` | `/categories/bags` | dynamic segment |
| `app/cart/page.tsx` | `/cart` | |
| `app/wishlist/page.tsx` | `/wishlist` | |
| `app/about/page.tsx` | `/about` | |
| `app/contact/page.tsx` | `/contact` | `actions.ts` next to it is not a route |
| anything else | e.g. `/hello` | `app/not-found.tsx` |

### Special files used

| File | What Next.js does with it |
| ---- | ------------------------- |
| `page.tsx` | The UI for that URL. Without it the folder is not a route. |
| `layout.tsx` | UI that wraps every page below it and **stays mounted** while you navigate between them. |
| `loading.tsx` | Automatic `<Suspense>` fallback while a page in that segment renders. |
| `not-found.tsx` | Shown when `notFound()` is called, or when no route matches. The nearest one wins. |
| `error.tsx` | Catches rendering errors below it; must be a Client Component. It receives `error` and `retry`. |

## 3. Layouts: what is shared, and where

```
RootLayout  (app/layout.tsx)           <html>, fonts, skip link, Header, <main>, Footer
├── Home, About, Contact, Cart, Wishlist pages     ← get header + footer only
└── CatalogLayout  (app/(catalog)/layout.tsx)      adds the category bar
    ├── /shop
    ├── /categories/[slug]
    └── /products/[slug]
```

- The **root layout** is required and renders the `<html>` and `<body>` tags. Because the header lives
  there, it is not re-rendered when you click between pages. Only the `children` part changes. That is
  also why the cart badge never flickers.
- The **nested layout** is worthwhile here because the shop, category and product pages all share the
  category bar, but the about, contact and cart pages shouldn't show it. A **route group** (`(catalog)`)
  lets them share a layout without adding `/catalog` to their URLs.

## 4. Dynamic routes

`/products/[slug]` and `/categories/[slug]` follow the same four steps:

1. **`generateStaticParams()`** returns every known slug. At build time Next.js pre-renders one HTML page per
   product (20) and per category (5), so they load instantly.
2. The page receives **`params`**, which is a **Promise** in Next.js 16. It is awaited inside a component
   wrapped in `<Suspense>`, so an unknown slug can still stream a skeleton immediately.
3. The slug is looked up: `getProductBySlug(slug)` or `getCategoryBySlug(slug)`. Both return
   `Product | undefined`.
4. If the result is `undefined`, the page calls **`notFound()`**, which renders that route's own
   `not-found.tsx`: "We couldn't find that piece" with links back to the shop.

`generateMetadata()` uses the same lookup to give each page its own `<title>` ("Lily Market Tote · Loop & Lily").

> Note: with Cache Components, an invalid slug is resolved while the response streams. The not-found UI and
> a `noindex` robots tag are shown, but the HTTP status is 200. Unknown paths such as `/hello` return a real 404.

## 5. Data flow

```
src/data/products.ts, categories.ts     (typed demo data = the "database")
            │
            ▼
src/lib/catalog.ts                       (the ONLY place that reads the raw arrays:
            │                             getProductBySlug, getFeaturedProducts, queryProducts…)
            ▼
Server Component pages (app/**/page.tsx) (call catalog functions while rendering on the server)
            │  props
            ▼
Reusable components                      ProductGrid → ProductCard → ProductImage → ProductArt
            │  props (only plain data: slug, name, availability)
            ▼
Small Client Components                  WishlistButton, QuickAddButton, PurchasePanel
            │  call actions
            ▼
src/store/cart.ts, wishlist.ts           (client state, saved to localStorage)
            │  useSyncExternalStore
            ▼
HeaderActions, CartView, WishlistView    (re-render automatically when the store changes)
```

- Data flows **down** as props. Pages never pass whole stores around.
- User actions flow **into the store** through plain functions (`addToCart`, `toggleWishlist`).
  Every component subscribed to that store updates. For example, the header badge changes when you click
  "Quick add" on a card far away in the page.
- Server → Client props must be serialisable (plain objects, strings, numbers). That's why
  `ShopCatalog` receives the product list as data, and why `CategoryNav` gets only `{ slug, name }`.

## 6. Server Components vs Client Components

In the App Router **every component is a Server Component unless its file starts with `"use client"`**.
Server Components render on the server and send HTML. They add no JavaScript to the browser bundle, and they
can read data directly. Client Components are also pre-rendered to HTML, but their code is sent to the
browser so they can use state, effects, event handlers and browser APIs.

### Server Components (no directive)

| Component | Why it can stay on the server |
| --------- | ----------------------------- |
| All `page.tsx` and `layout.tsx` files, `loading.tsx`, `not-found.tsx` | Read data and arrange components; no interactivity |
| `Header`, `Footer`, `Logo` | Static structure; the interactive bits are separate small components |
| `Hero`, `ValueStrip`, `CategoryShowcase`, `BrandStory`, `CustomOrderBanner` | Pure presentation |
| `ProductCard`, `ProductGrid`, `ProductImage`, `ProductArt` | Display only (see note below) |
| `Button`, `ButtonLink`, `Badge`, `Rating`, `Price`, `SectionHeading`, `EmptyState`, `Breadcrumbs` | Display only |

### Client Components (`"use client"`)

| Component | Why it needs the browser |
| --------- | ------------------------ |
| `NavLinks`, `CategoryNav` | `usePathname()` to highlight the active link |
| `MobileMenu` | open/close state, Escape key, scroll lock, portal into `<body>` |
| `HeaderActions` | Live cart/wishlist counts from localStorage |
| `WishlistButton`, `QuickAddButton` | Click handlers that change the stores |
| `PurchasePanel`, `QuantityControl` | Quantity state (`useState`) and add-to-cart |
| `ShopCatalog` | Search-as-you-type, filter chips, sort; reads and writes URL search params |
| `CartView`, `WishlistView` | Read localStorage; quantity and remove controls |
| `ContactSection`, `ContactForm` | Form state, validation messages, `useActionState` with the Server Action |
| `app/error.tsx` | Next.js requires error boundaries to be Client Components |

**Keeping the boundary small.** On a product page, the page, image, details and related products are all
server-rendered. Only `PurchasePanel` (quantity and buttons) ships JavaScript. The `ProductCard` has no
directive either. Only the two tiny buttons inside it are client code.

**Shared components.** `ProductGrid` and `ProductCard` are also rendered *inside* client components
(`ShopCatalog`, `WishlistView`). A file without `"use client"` that is imported by a client component
becomes part of the client bundle there. That works because these components use no server-only APIs.

**Server Action.** `app/contact/actions.ts` starts with `"use server"`. The contact form (client) calls it,
and the code runs only on the server, where the same `validateContact()` checks the data again. The browser
must never be trusted.

## 7. State: where it lives and how it persists

| State | Where | Why |
| ----- | ----- | --- |
| Product and category data | `src/data` (server) | Never changes while the app runs |
| Shop search, category, sort | The **URL** (`?q=&category=&sort=`), plus local state for the search text | Shareable, bookmarkable, survives refresh |
| Cart items | `src/store/cart.ts` → `localStorage["loop-and-lily:cart"]` | Persists across visits; no backend needed |
| Wishlist | `src/store/wishlist.ts` → `localStorage["loop-and-lily:wishlist"]` | Same |
| Quantity picker, "Added!" flash, menu open | `useState` inside the component | Only that component cares |
| Contact form | `useState` (fields) + `useActionState` (server result) | Local to the form |

### How persistence works (`create-persistent-store.ts`)

- The cart stores only `{ slug, quantity }`, never prices. Prices are looked up again from the catalogue,
  so they can't go stale or be edited in localStorage.
- Components subscribe with React's **`useSyncExternalStore`**:
  - On the server and during hydration it uses an empty "server snapshot", because the server has no
    localStorage. That avoids a hydration mismatch.
  - In the browser it reads localStorage once and caches the value.
  - Every write updates memory and localStorage, then notifies all subscribers.
  - A `storage` event listener keeps **other open tabs** in sync.
- Saved data is **validated** (`isCart`, `isWishlist` type guards). Corrupted JSON falls back to an empty
  cart instead of crashing.
- `useHydrated()` lets the cart and wishlist pages show a skeleton until the browser data is ready, instead of
  briefly saying "your cart is empty".

## 8. Loading, empty and error states

| Situation | What the user sees |
| --------- | ------------------ |
| Catalog page still rendering | `(catalog)/loading.tsx` skeleton grid |
| Product or category page waiting for params | Suspense skeletons inside the page |
| Shop waiting for URL search params | `ProductGridSkeleton` (Suspense fallback) |
| Cart or wishlist before localStorage is read | Skeletons (`useHydrated`) |
| No search results, empty cart, empty wishlist | `EmptyState` with a helpful action |
| Unknown product, category or URL | Three different `not-found.tsx` pages |
| Unexpected rendering error | `error.tsx` with "Try again" (`retry`) |
| Contact form invalid / sending / sent | Field errors + summary, "Sending…" button, success panel |
