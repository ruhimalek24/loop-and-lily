import { Star } from "lucide-react";

interface RatingProps {
  value: number;
  count?: number;
  size?: "sm" | "md";
}

/** Five stars, filled proportionally to the rating (4.5 → four and a half stars). */
export default function Rating({ value, count, size = "sm" }: RatingProps) {
  const px = size === "sm" ? 14 : 18;
  const percent = `${Math.max(0, Math.min(5, value)) * 20}%`;

  return (
    <div className="flex items-center gap-2" aria-label={`Rated ${value.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ""}`}>
      <span className="relative inline-flex" aria-hidden="true">
        <span className="flex text-linen">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} size={px} fill="currentColor" strokeWidth={0} />
          ))}
        </span>
        <span className="absolute inset-0 flex overflow-hidden text-cocoa" style={{ width: percent }}>
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} size={px} fill="currentColor" strokeWidth={0} className="shrink-0" />
          ))}
        </span>
      </span>
      <span className={`${size === "sm" ? "text-xs" : "text-sm"} text-cocoa`} aria-hidden="true">
        {value.toFixed(1)}
        {count !== undefined && <span className="text-cocoa/60"> ({count})</span>}
      </span>
    </div>
  );
}
