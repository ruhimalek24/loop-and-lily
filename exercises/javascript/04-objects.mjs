// Exercise 4 – Objects: properties, destructuring, spread, optional chaining, Object helpers
// Run: node exercises/javascript/04-objects.mjs

const product = {
  slug: "clover-the-bunny",
  name: "Clover the Bunny",
  price: 1650,
  details: { height: "32 cm", filling: "polyester" },
  badges: ["new"],
};

// Dot and bracket access
console.log(product.name, product["price"]);

// Destructuring: pull properties into variables (with a rename and a default)
const { name, price: cost, rating = "no rating yet" } = product;
console.log(name, cost, rating);

// Nested destructuring
const {
  details: { height },
} = product;
console.log("Height:", height);

// Spread: copy an object and change one field WITHOUT changing the original (immutability).
// The cart store does exactly this: { ...item, quantity: item.quantity + 1 }
const cartItem = { slug: product.slug, quantity: 1 };
const updated = { ...cartItem, quantity: cartItem.quantity + 1 };
console.log("Before:", cartItem, "After:", updated);

// Optional chaining (?.) and nullish coalescing (??) for values that may be missing
console.log("Colour:", product.details?.colour ?? "not specified");
console.log("Discount:", product.discount?.percent ?? 0);

// Object.keys / values / entries
console.log("Keys:", Object.keys(product));
for (const [key, value] of Object.entries(product.details)) {
  console.log(`  ${key}: ${value}`);
}

// Objects as lookup tables (used in the app for sort labels and badge styles)
const sortLabels = { featured: "Featured", newest: "Newest", "price-asc": "Price: low to high" };
console.log("Label for price-asc:", sortLabels["price-asc"]);

// JSON: how the cart is saved in localStorage
const saved = JSON.stringify([updated]);
console.log("Saved string:", saved, "→ parsed back:", JSON.parse(saved));

// TRY IT: write `withBadge(product, badge)` that returns a NEW product with the badge added to `badges`.
