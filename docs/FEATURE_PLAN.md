# Feature plan – LOOP & LILY

Written **before coding**, as the Day 6 activity asks. It breaks the store into small, reviewable pieces
and lists the risks, edge cases and checks for each one.

## Goal

A multi-page Next.js (App Router + TypeScript) storefront for a handmade crochet brand. It uses local demo
data only: no backend, no payment and no API keys. Cart and wishlist are saved in the browser.

## Build order (one small task at a time)

| # | Task | Done when |
| - | ---- | --------- |
| 1 | Project setup: Next.js, TypeScript, Tailwind, ESLint, `@/*` alias, Lucide | `npm run dev` shows the starter page |
| 2 | Design tokens (colours, fonts, radii) in `globals.css` | Tailwind classes such as `bg-cream` and `text-cocoa` work |
| 3 | Types (`src/types`) and demo data (`src/data`) | `tsc` passes, and every product has a valid category |
| 4 | Data helpers (`src/lib/catalog.ts`) | Pages never touch the raw arrays directly |
| 5 | Root layout: header, footer, mobile menu | Every page shares the same frame |
| 6 | Reusable UI: buttons, badges, rating, price, product card, product art | The same card is used on every listing |
| 7 | Home page | Hero, categories, featured, brand story, new arrivals |
| 8 | Catalog route group with a shared layout: shop, category and product pages | Dynamic routes work, and bad slugs show "not found" |
| 9 | Cart and wishlist stores (client, `localStorage`) | Counts survive a page refresh and stay in sync across tabs |
| 10 | Cart page and wishlist page | Quantity controls, remove, subtotal, empty states |
| 11 | About page and contact page (validated form plus a Server Action) | Field errors, success and error messages |
| 12 | `loading.tsx`, `error.tsx`, `not-found.tsx` | Each state can be seen and looks on-brand |
| 13 | Docs, JavaScript exercises, lint, build, Git commit | All checks pass |

## Server vs Client decision (planned up front)

- **Server Components (the default):** pages, layouts, header and footer shell, product cards, product art,
  category banners, related products. They only *display* data.
- **Client Components (`"use client"`):** only the parts that react to the user. That means the mobile menu,
  cart and wishlist buttons and counters, shop search/filter/sort, quantity controls, the cart and wishlist
  pages (they read `localStorage`), the contact form, and the error boundary (Next.js requires it).

## Risks and edge cases

- **Hydration mismatch:** the server can't read `localStorage`. The cart is read through
  `useSyncExternalStore`, which uses an empty "server snapshot" for the first render. Cart and wishlist pages
  show a skeleton until the browser data has loaded, so they never flash "your cart is empty".
- **Corrupted `localStorage`:** saved JSON is validated before use. Bad data falls back to an empty cart.
- **Removed products:** a cart entry whose product no longer exists is ignored.
- **Quantity limits:** quantities stay between 1 and 10. Sold-out items can't be added.
- **Invalid URLs:** `/products/unknown` and `/categories/unknown` call `notFound()` and show a friendly page
  with links back to the shop.
- **Honesty:** there is no checkout. The cart says that clearly, and the contact form says the message
  isn't actually emailed.

## Verification checklist

- [ ] `npx tsc --noEmit`: no TypeScript errors
- [ ] `npm run lint`: no ESLint errors
- [ ] `npm run build`: production build succeeds
- [ ] Browser walkthrough: every route, cart/wishlist persistence, filters, contact form, 404s, mobile menu
- [ ] JavaScript exercises run with `npm run exercises`
