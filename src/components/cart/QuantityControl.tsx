"use client";

import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY } from "@/store/cart";

interface QuantityControlProps {
  value: number;
  /** Function-typed prop: the parent decides what happens with the new quantity. */
  onChange: (quantity: number) => void;
  label: string;
  size?: "sm" | "md";
}

/** − / + stepper used on the product page and in the cart. Keeps values between 1 and MAX_QUANTITY. */
export default function QuantityControl({ value, onChange, label, size = "md" }: QuantityControlProps) {
  const box = size === "sm" ? "h-10" : "h-13";
  const btn = size === "sm" ? "w-9" : "w-12";

  return (
    <div className={`inline-flex ${box} items-center rounded-full border border-charcoal/20 bg-white`} role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Decrease quantity"
        className={`flex h-full ${btn} items-center justify-center rounded-l-full text-charcoal transition hover:bg-cocoa/8 disabled:opacity-30`}
      >
        <Minus size={15} />
      </button>
      <output aria-live="polite" className="min-w-8 text-center text-sm font-medium tabular-nums">
        {value}
      </output>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_QUANTITY}
        aria-label="Increase quantity"
        className={`flex h-full ${btn} items-center justify-center rounded-r-full text-charcoal transition hover:bg-cocoa/8 disabled:opacity-30`}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
