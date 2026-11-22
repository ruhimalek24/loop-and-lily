import type { ReactNode } from "react";

export type BadgeTone = "rose" | "sage" | "cocoa" | "cream" | "muted";

const tones: Record<BadgeTone, string> = {
  rose: "bg-rose-soft text-rose-deep",
  sage: "bg-sage-soft text-sage-deep",
  cocoa: "bg-cocoa text-cream",
  cream: "bg-cream/90 text-charcoal backdrop-blur",
  muted: "bg-charcoal/8 text-charcoal/60",
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export default function Badge({ tone = "cream", children, className = "" }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[0.68rem] font-medium tracking-[0.12em] uppercase ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
