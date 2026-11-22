import type { ReactNode } from "react";

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  /** Optional element on the right, e.g. a "View all" link. */
  action?: ReactNode;
  align?: "left" | "center";
  /** Heading level, so each page keeps a correct outline (one h1, then h2s). */
  as?: "h1" | "h2";
}

export default function SectionHeading({ eyebrow, title, description, action, align = "left", as: Heading = "h2" }: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div className={`flex flex-col gap-6 ${centered ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"}`}>
      <div className={centered ? "max-w-2xl" : "max-w-xl"}>
        <p className="eyebrow">{eyebrow}</p>
        <Heading className="mt-3 font-display text-4xl leading-[1.05] font-medium text-charcoal md:text-5xl">{title}</Heading>
        {description && <p className="mt-4 text-base leading-relaxed text-cocoa">{description}</p>}
      </div>
      {action}
    </div>
  );
}
