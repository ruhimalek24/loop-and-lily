# JavaScript exercises (5)

The training schedule asks for five JavaScript exercises covering variables, functions, arrays, objects and
async/await. Each one uses Loop & Lily store data, and each ends with a **TRY IT** challenge.

| # | File | Topic | Where the same idea appears in the app |
| - | ---- | ----- | -------------------------------------- |
| 1 | `01-variables.mjs` | `const`/`let`, block scope, template literals | `src/lib/format.ts` |
| 2 | `02-functions.mjs` | declarations, arrow functions, defaults, closures, callbacks | `formatPrice`, the comparators in `src/lib/catalog.ts` |
| 3 | `03-arrays.mjs` | `map`, `filter`, `find`, `some`, `reduce`, non-mutating `sort` | `queryProducts`, `useCartSummary` |
| 4 | `04-objects.mjs` | destructuring, spread, `?.`, `??`, `Object.entries`, JSON | cart updates in `src/store/cart.ts` |
| 5 | `05-async-await.mjs` | promises, `await`, `try/catch`, `Promise.all` | `await params` in dynamic pages, the contact Server Action |

Run one exercise:

```bash
node exercises/javascript/03-arrays.mjs
```

Run all five:

```bash
npm run exercises
```
