// Exercise 1 – Variables: const, let, scope and template literals
// Run: node exercises/javascript/01-variables.mjs

// `const` = the name can't be re-assigned. Use it by default.
const storeName = "Loop & Lily";
const freeShippingThreshold = 2999; // rupees

// `let` = the value will change later.
let cartTotal = 0;
cartTotal += 2450; // Lily Market Tote
cartTotal += 690; // Sunny Day Sunflower

// Template literals (backticks) insert values with ${...}.
console.log(`Welcome to ${storeName}!`);
console.log(`Cart total: ₹${cartTotal}`);

// A ternary picks one of two values.
const shippingMessage =
  cartTotal >= freeShippingThreshold ? "You get free shipping!" : `Add ₹${freeShippingThreshold - cartTotal} more for free shipping.`;
console.log(shippingMessage);

// Block scope: `let`/`const` only exist inside the { } where they are declared.
if (cartTotal > 0) {
  const discountCode = "LOOP10";
  console.log(`Inside the block the code is ${discountCode}`);
}
console.log(`Outside the block, typeof discountCode = ${typeof discountCode}`); // "undefined"

// `const` objects can still be changed inside: only the name binding is fixed.
const customer = { name: "Asha" };
customer.name = "Asha Rao";
console.log(`Customer: ${customer.name}`);

// TRY IT: change cartTotal so the message says you get free shipping.
