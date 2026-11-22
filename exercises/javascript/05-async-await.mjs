// Exercise 5 – Async/await: promises, try/catch, Promise.all
// Run: node exercises/javascript/05-async-await.mjs

// A fake "API" that answers after a delay, like a real network request would.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const stock = { "lily-market-tote": 4, "rosebud-bucket-hat": 0, "forever-tulip-trio": 12 };

async function fetchStock(slug) {
  await wait(300); // pretend network time
  if (!(slug in stock)) throw new Error(`Unknown product: ${slug}`);
  return { slug, inStock: stock[slug] };
}

// await pauses this function (not the whole program) until the promise settles.
async function checkOne() {
  console.log("Checking the tote…");
  const result = await fetchStock("lily-market-tote");
  console.log("Tote:", result);
}

// try/catch handles a rejected promise, just like a synchronous error.
async function checkMissing() {
  try {
    await fetchStock("does-not-exist");
  } catch (error) {
    console.log("Handled error:", error.message);
  }
}

// Promise.all runs requests at the same time and waits for all of them.
async function checkMany() {
  const started = Date.now();
  const results = await Promise.all(["lily-market-tote", "rosebud-bucket-hat", "forever-tulip-trio"].map(fetchStock));
  console.log(`Checked ${results.length} items in ~${Date.now() - started} ms (parallel, not 900 ms)`);
  for (const { slug, inStock } of results) console.log(`  ${slug}: ${inStock > 0 ? `${inStock} left` : "sold out"}`);
}

// Run them in order.
await checkOne();
await checkMissing();
await checkMany();

// In the app: route `params` is a Promise in Next.js 16, so pages do `const { slug } = await params;`
// and the contact form's Server Action is an `async` function (src/app/contact/actions.ts).

// TRY IT: write `fetchWithTimeout(slug, ms)` using Promise.race so slow requests fail after `ms`.
