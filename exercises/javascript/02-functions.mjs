// Exercise 2 – Functions: declarations, arrow functions, default parameters, callbacks
// Run: node exercises/javascript/02-functions.mjs

// A function declaration.
function formatPrice(amount) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

// An arrow function with a default parameter (quantity = 1 when not given).
const lineTotal = (price, quantity = 1) => price * quantity;

// A function that returns a function (a "closure" remembers `percent`).
const makeDiscount = (percent) => (price) => Math.round(price * (1 - percent / 100));
const festiveSale = makeDiscount(10);

// A function that takes another function as an argument (a "callback").
function applyToAll(prices, transform) {
  const result = [];
  for (const price of prices) result.push(transform(price));
  return result;
}

console.log(formatPrice(2450)); // ₹2,450
console.log(formatPrice(lineTotal(1250, 3))); // ₹3,750
console.log(formatPrice(lineTotal(690))); // ₹690  (default quantity 1)
console.log(formatPrice(festiveSale(2000))); // ₹1,800
console.log(applyToAll([2450, 1250, 690], festiveSale).map(formatPrice)); // all prices −10%

// The same idea is used in the app: src/lib/format.ts → formatPrice(amount: number): string

// TRY IT: write `makeBundlePrice(items)` that adds up prices and takes 15% off when there are 3 or more.
