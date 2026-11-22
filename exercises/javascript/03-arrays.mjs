// Exercise 3 – Arrays: map, filter, find, some, reduce, sort (without mutating)
// Run: node exercises/javascript/03-arrays.mjs

const products = [
  { name: "Lily Market Tote", category: "bags", price: 2450, rating: 4.9 },
  { name: "Forever Tulip Trio", category: "flowers", price: 1250, rating: 4.9 },
  { name: "Sunny Day Sunflower", category: "flowers", price: 690, rating: 4.8 },
  { name: "Biscuit the Teddy Bear", category: "plushies", price: 1890, rating: 5.0 },
  { name: "Ripple Coaster Set", category: "home-decor", price: 790, rating: 4.8 },
];

// map → a new array with every item transformed
const names = products.map((product) => product.name);
console.log("Names:", names);

// filter → only the items that pass a test
const flowers = products.filter((product) => product.category === "flowers");
console.log("Flowers:", flowers.map((p) => p.name));

// find → the FIRST match (or undefined). Used for /products/[slug] in the app.
const bear = products.find((product) => product.name.includes("Bear"));
console.log("Found:", bear?.name);

// some → is at least one item true?
console.log("Anything under ₹700?", products.some((product) => product.price < 700));

// reduce → combine everything into one value
const total = products.reduce((sum, product) => sum + product.price, 0);
console.log("Total of all prices:", total);

// sort → copy first ([...arr]) so the original order is kept
const cheapestFirst = [...products].sort((a, b) => a.price - b.price);
console.log("Cheapest first:", cheapestFirst.map((p) => `${p.name} ₹${p.price}`));
console.log("Original first item is still:", products[0].name);

// Chaining: top-rated flowers' names
console.log(
  "Top-rated flowers:",
  products.filter((p) => p.category === "flowers" && p.rating >= 4.9).map((p) => p.name),
);

// The shop page does the same in src/lib/catalog.ts → queryProducts() (filter + sort).

// TRY IT: use reduce to count how many products are in each category, e.g. { flowers: 2, bags: 1, … }
