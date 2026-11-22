import { formatPrice } from "@/lib/format";

interface PriceProps {
  amount: number;
  compareAt?: number;
  size?: "sm" | "lg";
}

export default function Price({ amount, compareAt, size = "sm" }: PriceProps) {
  return (
    <p className="flex items-baseline gap-2">
      <span className={size === "lg" ? "font-display text-3xl font-semibold text-charcoal" : "text-[0.95rem] font-medium text-charcoal"}>
        {formatPrice(amount)}
      </span>
      {compareAt && compareAt > amount && (
        <span className="text-sm text-cocoa/60 line-through">
          <span className="sr-only">Was </span>
          {formatPrice(compareAt)}
        </span>
      )}
    </p>
  );
}
