# LOOP & LILY – Handmade Crochet Store

A beginner friendly Next.js project: a premium, editorial-style storefront for a handmade crochet brand. Built with **Next.js 16 (App Router)**,
**TypeScript** and **Tailwind CSS** as the Week 2 · Day 6 training activity (Next.js application structure).

> Demo project: all products are local demo data. There is no checkout or payment, and the contact form
> doesn't send email.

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
  texture. Real photos can be dropped in through the `ProductImage` union type.
- **States:** loading skeletons, empty states, three not-found pages, an error boundary, and a responsive
  mobile menu.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script | What it does |
| ------ | ------------ |
| `npm run dev` | Development server |
| `npm run build` / `npm run start` | Production build / serve it |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript check (`tsc --noEmit`) |
| `npm run exercises` | Run the five JavaScript exercises |

No environment variables are needed.

## Documentation

| Document | Contents |
| -------- | -------- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Folder structure, routing, layouts, dynamic routes, data flow, Server vs Client Components, state |
| [`docs/TYPESCRIPT_GUIDE.md`](docs/TYPESCRIPT_GUIDE.md) | Types, interfaces, unions and function typing, with examples from this code |
| [`docs/ENVIRONMENT_SETUP.md`](docs/ENVIRONMENT_SETUP.md) | Setup checklist: versions, install, run, build, Git |
| [`docs/FEATURE_PLAN.md`](docs/FEATURE_PLAN.md) | The plan written before coding: tasks, risks, verification |
| [`exercises/javascript/`](exercises/javascript/README.md) | Five JavaScript exercises (variables, functions, arrays, objects, async/await) |

## Tech stack

Next.js 16.4 · React 19.3 · TypeScript 5.9 · Tailwind CSS 4.3 · ESLint 9 · lucide-react.
