# LOOP & LILY – Handmade Crochet Store

A beginner friendly Next.js project: a premium, editorial-style storefront for a handmade crochet brand. Built with **Next.js 16 (App Router)**,
**TypeScript** and **Tailwind CSS** as the Week 2 · Day 6 training activity (Next.js application structure).

> Demo project: there is no checkout or payment, and the contact form doesn't send email.
> Since **Week 3 · Day 15** the catalogue lives in **PostgreSQL** (via Prisma) and has a small admin area for
> creating, editing and deleting products. See [Day 15](#day-15-full-stack-integration-postgresql--prisma).

## Features

- **8 pages:**
  - `/` Home: hero, categories, featured pieces, brand story, new arrivals
  - `/shop` catalogue: search, category filter and sort, all saved in the URL
  - `/products/[slug]` product detail (dynamic route)
  - `/categories/[slug]` category page (dynamic route)
  - `/wishlist`, `/cart` (quantity controls, remove, subtotal, free-shipping progress)
  - `/about`, `/contact` (validated form backed by a Server Action)
- **Cart and wishlist:** client-side stores, persisted to `localStorage` and synced across tabs.
- **Imagery:** 20 products in 5 categories, each with an original illustration drawn in SVG with a crochet-stitch
  texture. The admin can upload a real photo (JPEG / PNG / WebP, max 2 MB, stored in PostgreSQL) for any product.
- **Stock, checkout and orders:** stock lives in PostgreSQL; customers register / log in, check out (simulated
  payment) and see their own orders. See [Stock, photos, customers and orders](#day-15-part-2-stock-photos-customers-and-orders).
- **States:** loading skeletons, empty states, three not-found pages, an error boundary, and a responsive
  mobile menu.

## Quick start

```bash
npm install              # also runs `prisma generate`
copy .env.example .env   # then fill in the database URLs, admin values and CUSTOMER_SESSION_SECRET
npm run db:create && npm run db:migrate && npm run db:seed
npm run dev              # http://localhost:3000
```

| Script | What it does |
| ------ | ------------ |
| `npm run dev` | Development server |
| `npm run build` / `npm run start` | Production build / serve it |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript check (`tsc --noEmit`) |
| `npm run test` | Vitest: unit tests + integration tests on the **test** database |
| `npm run db:create` | Create `day15_loop_lily` and `day15_loop_lily_test` if missing (never drops) |
| `npm run db:migrate` / `db:migrate:test` | Apply migrations (`prisma migrate deploy`, never resets) |
| `npm run db:seed` / `db:seed:test` | Copy the demo catalogue into the database (create-only) |
| `npm run exercises` | Run the five JavaScript exercises |

`npm run build` needs the database running: product and category pages are prerendered from it.

## Documentation

| Document | Contents |
| -------- | -------- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Folder structure, routing, layouts, dynamic routes, data flow, Server vs Client Components, state |
| [`docs/TYPESCRIPT_GUIDE.md`](docs/TYPESCRIPT_GUIDE.md) | Types, interfaces, unions and function typing, with examples from this code |
| [`docs/ENVIRONMENT_SETUP.md`](docs/ENVIRONMENT_SETUP.md) | Setup checklist: versions, install, run, build, Git |
| [`docs/FEATURE_PLAN.md`](docs/FEATURE_PLAN.md) | The plan written before coding: tasks, risks, verification |
| [`exercises/javascript/`](exercises/javascript/README.md) | Five JavaScript exercises (variables, functions, arrays, objects, async/await) |

## Tech stack

Next.js 16.4 · React 19.3 · TypeScript 5.9 · Tailwind CSS 4.3 · ESLint 9 · lucide-react ·
PostgreSQL 14 · Prisma 7.10 · Zod 4 · Vitest 5.

## Day 15: Full-stack integration (PostgreSQL + Prisma)

### Data flow

```
Browser ──URL (?q=&category=&sort=)──▶ Server Component ──▶ src/lib/catalog.ts ('use cache', tag "products")
   │                                                             │
   │  admin form ──▶ Server Action ──┐                           ▼
   │  JSON client ─▶ /api/products ──┴─▶ src/server/products/service.ts (Zod) ──▶ Prisma ──▶ PostgreSQL
   │                                       afterwards: updateTag / revalidateTag("products")
   └── cart & wishlist (localStorage) read product data from <CatalogProvider> (root layout)
```

| Part | Files |
| ---- | ----- |
| Schema + migration (enums, FK Restrict, 9 hand-written CHECK constraints) | `prisma/schema.prisma`, `prisma/migrations/` |
| Connection guard: local server + Day 15 database names only | `src/server/database-url.ts` |
| Cached reads for pages (same function names as before, now `async`) | `src/lib/catalog.ts` |
| Search / filter / sort in SQL (parameterized, LIKE wildcards escaped) | `src/server/catalog/query.ts` |
| Create / update / delete + error mapping (P2002 → 409, P2025 → 404, P2039 → 422) | `src/server/products/` |
| Validation (strict: unknown fields such as `rating` are rejected; the slug can't change) | `src/lib/product-schema.ts` |
| Admin UI | `/admin/login`, `/admin/products`, `/admin/products/new`, `/admin/products/[id]/edit` |
| JSON API | `GET/POST /api/products`, `GET/PUT/DELETE /api/products/:id` |

### Admin protection (lightweight, no admin user accounts)

`ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in `.env`. A correct password sets an httpOnly, SameSite=Strict cookie
holding `<expiry>.<HMAC>` (8 hours; changing the password or the secret logs every session out).

| Layer | What it does |
| ----- | ------------ |
| `src/proxy.ts` | `/admin/*` without a valid cookie: pages → redirect to `/admin/login`, other methods → **401** |
| `requireAdmin()` | Every admin page and Server Action checks again (Proxy alone is not enough) |
| API mutations | **401** without a valid cookie, **403** when `Origin` ≠ `Host` (cross-site) |
| Login | Constant-time password check; 5 failed attempts → 15-minute lock (global, in memory) |

### Tests and checks

`npm run test` → 174 passing tests in 9 files (112 from part 1, 62 added in part 2). Integration tests use only `day15_loop_lily_test`, mark their rows
with a `vitest-<run>-` slug prefix and remove only those rows at the end. Also verified: lint, type-check, build,
and a smoke test against the production build (pages, search, 401/403, create → visible in shop → delete).

### Reviews (multi-agent)

A planner agent designed the integration before coding. After coding, independent **architect**, **test** and
**security** agents reviewed the change (read-only; `.env` never opened). The main session verified each finding
before fixing it.

| Finding | Source | Status |
| ------- | ------ | ------ |
| `?host=` in a connection URL overrides `localhost` in the pg driver → guard bypass | security + test | ✅ Fixed: only harmless query parameters allowed; tests added |
| Login rate limit keyed on spoofable `X-Forwarded-For`; check-then-record race | security | ✅ Fixed: global key, attempt counted before the check, expired entries pruned |
| Changing the password didn't invalidate sessions | security | ✅ Fixed: token bound to the password hash (logout still only deletes the cookie) |
| `%` / `_` acted as wildcards in search | own test | ✅ Fixed: `escapeLike()` |
| Free-text searches / random slugs could fill the cache | architect + security | ✅ Fixed: text search uncached, slug checked before the cached lookup |
| Sold-out items still counted in the cart subtotal | architect | ✅ Fixed |
| A database failure in the root layout isn't caught by `error.tsx` | architect | ✅ Added `global-error.tsx` |
| Header / category bar crashed pages with request-time URLs (new products) | smoke test | ✅ Fixed: `<Suspense>` around `usePathname` components |
| Missing tests: proxy, Server Actions without login, token boundaries, form ↔ schema, seed data, re-seed | test | ✅ Added |
| Cookie without the `__Host-` prefix; public API not rate-limited | security | ⚠️ Accepted for local learning |
| Re-running the seed re-creates products the admin deleted (matched by slug) | architect | ⚠️ Documented: the seed is create-only by design |
| Categories are a fixed list of 5; `details` / `badges` arrays are nullable in SQL | architect | ⚠️ Accepted: categories have no admin UI |
| A deleted product's page answers 200 + `noindex` (streamed not-found) | architect | ⚠️ Framework behaviour with Cache Components |

## Day 15 (part 2): stock, photos, customers and orders

> **Payment is simulated.** This is a demo store: no card details are asked for and no money is taken.
> Pressing **Place order** at checkout counts as a successful purchase: the order is saved and the stock goes down.
> The cart and checkout pages say the same thing.

### New database structures (migration `20261204000000_stock_images_customers_orders`, additive only)

| Table / column | Purpose | Rules (enforced by PostgreSQL) |
| -------------- | ------- | ------------------------------ |
| `products.stock` | Units left to sell | `INT NOT NULL DEFAULT 0`, `CHECK (stock >= 0)` |
| `product_images` | Uploaded photo per product (`BYTEA`) | PK/FK `product_id` → products **ON DELETE CASCADE**; `content_type` only JPEG/PNG/WebP; `size` 1 B – 2 MB and equal to the byte length |
| `customers` | Shop customers (separate from the admin) | unique e-mail, stored lower-case; scrypt password hash, never the password |
| `orders` | One placed order | FK `customer_id` **ON DELETE RESTRICT** (history can't vanish); `total > 0`; enum `order_status` = `placed` |
| `order_items` | Order lines with **snapshots** (name, slug, unit price) | FK `order_id` CASCADE; `product_id` **ON DELETE SET NULL**; `quantity > 0`, `unit_price > 0`, `line_total = unit_price × quantity` |

Existing products got `stock = 0` from the column default (no guessed numbers), so they show **Sold out** until the
admin enters the real stock in **Admin → Edit**. The migration was applied with `prisma migrate deploy` to the test
database first, then the main one; nothing was dropped or reset, and the earlier migration was not changed.

### Purchase flow

```
Cart (localStorage: slug + quantity only)
  └─ Checkout ─▶ not logged in? ─▶ /account/login?next=/checkout (or Register) ─▶ back to /checkout, cart still there
       └─ Place order ─▶ Server Action placeOrderAction (login checked again)
            └─ ONE transaction (src/server/orders/service.ts):
                 1. read products by slug; prices come from the database, never from the browser
                 2. per line: UPDATE products SET stock = stock - qty WHERE id = ? AND stock >= qty AND not sold out
                    0 rows updated → error → the WHOLE transaction rolls back (no partial order, no stock change)
                 3. INSERT order + order_items (snapshots)
            └─ success: catalogue cache expired (updateTag "products"), cart cleared, /account/orders/:id
```

- **No overselling, even at the same moment:** PostgreSQL locks the product row during the conditional `UPDATE`
  and re-checks `stock >= qty` after a concurrent update commits, so two buyers can't both get the last piece.
  A test fires parallel orders at a product with stock 1 (and 6 buyers at stock 3) and checks exactly 1 (or 3) win.
- Stock only changes when an order is placed: never on viewing, adding to the cart or opening checkout.
- Stock 0 → shown as **Sold out**, Add to cart disabled, checkout refused (the admin's "Sold out" label does the same).
- The cart warns about sold-out lines and quantities above the stock and blocks checkout until they are fixed.

### Customer accounts (separate from the admin)

| | Customer | Admin |
| - | -------- | ----- |
| Pages | `/account/register`, `/account/login`, `/account/orders`, `/account/orders/:id`, `/checkout` | `/admin/*` |
| Cookie | `ll_customer` (`SameSite=Lax`, 7 days) | `ll_admin` (`SameSite=Strict`, 8 hours) |
| Secret | `CUSTOMER_SESSION_SECRET` (must differ from the admin secret) | `ADMIN_SESSION_SECRET` |
| Signed context | `loop-and-lily:customer:v1` | `loop-and-lily:admin:v1` |

- A customer token never passes the admin check (different cookie, secret and context; tested), and customer login
  never sets the admin cookie. The admin area stays hidden from customers.
- Passwords: Node's built-in `scrypt` with a random salt per password (no new dependency). Unknown e-mails take as
  long to check as wrong passwords. 5 failed logins per account → 15-minute lock.
- `?next=` after login only accepts `/checkout` and `/account/orders…` (no open redirect).
- **My orders** queries always filter by the logged-in customer's id: another customer's order id gives 404.
- Deleting a product keeps past orders intact: the line keeps its name, price and total, and shows "no longer available".

### Product photos

- Admin form → **Product image** → *Upload photo* (default for new products) or *Illustration*. Editing without
  choosing a file keeps the current photo.
- Checked on the server by the file's first bytes (magic bytes), not its name or the browser's type: only JPEG, PNG
  and WebP; SVG is refused (it can contain scripts). Max 2 MB (checked in the browser, on the server and by a CHECK).
- The product and its photo are saved in one transaction. The photo is served by `GET /api/product-images/:productId`
  with `X-Content-Type-Options: nosniff`; its URL carries `?v=<version>`, so a new upload is never hidden by caching.
- `next.config.ts`: `experimental.serverActions.bodySizeLimit = "3mb"` (default 1 MB) so a 2 MB photo fits.

### Navigation

- Logged-in admin: a bar **Admin · Manage products / Add product** on every shop page, and **Edit this product** on
  product pages. Shoppers and customers never see it (rendered on the server only after the admin cookie is verified).
- Admin pages have a **View shop** button. The header has an account icon (→ My orders, or login for guests).

### Part 2 files

| Area | Files |
| ---- | ----- |
| Database | `prisma/schema.prisma`, `prisma/migrations/20261204000000_stock_images_customers_orders/migration.sql` |
| Stock + photos | `src/server/products/service.ts`, `src/lib/product-image-upload.ts`, `src/lib/product-schema.ts`, `src/lib/product-form.ts`, `src/app/api/product-images/[productId]/route.ts`, `src/components/admin/ProductForm.tsx` |
| Customers | `src/server/customers/{password,session,service}.ts`, `src/server/auth/customer.ts`, `src/lib/customer-schema.ts`, `src/app/account/**`, `src/components/account/**` |
| Orders | `src/server/orders/service.ts`, `src/app/checkout/**`, `src/components/checkout/CheckoutView.tsx`, `src/components/cart/CartView.tsx`, `src/store/cart.ts` |
| Navigation | `src/components/admin/{AdminBar,AdminEditLink,AdminHeader}.tsx`, `src/components/layout/{Header,HeaderActions}.tsx` |
| Tests | `tests/customers-images.test.ts`, `tests/customer-actions.test.ts`, `tests/orders.integration.test.ts` |
