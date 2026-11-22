import type { Availability } from "@/types/product";

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** Function typing: takes a number, always returns a string such as "₹2,450". */
export const formatPrice = (amount: number): string => rupees.format(amount);

/** Human-readable label and tone for each availability value. */
export const availabilityInfo: Record<Availability, { label: string; tone: "sage" | "rose" | "cocoa" | "muted" }> = {
  "in-stock": { label: "In stock", tone: "sage" },
  "low-stock": { label: "Only a few left", tone: "rose" },
  "made-to-order": { label: "Made to order", tone: "cocoa" },
  "sold-out": { label: "Sold out", tone: "muted" },
};

/** Free-shipping threshold used by the cart summary (a demo estimate, not a real shipping quote). */
export const FREE_SHIPPING_THRESHOLD = 2999;

export const pluralize = (count: number, singular: string, plural = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : plural}`;
