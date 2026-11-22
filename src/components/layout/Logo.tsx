import Link from "next/link";

/** Wordmark with a small hand-drawn loop flower. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="Loop & Lily, home">
      <svg viewBox="0 0 32 32" className="size-8 text-rose transition duration-500 group-hover:rotate-45" aria-hidden="true">
        {[0, 72, 144, 216, 288].map((angle) => (
          <ellipse key={angle} cx="16" cy="8.5" rx="4.6" ry="7" fill="currentColor" opacity="0.85" transform={`rotate(${angle} 16 16)`} />
        ))}
        <circle cx="16" cy="16" r="4" fill="#705548" />
      </svg>
      <span className="font-display text-[1.2rem] leading-none font-semibold tracking-[0.12em] whitespace-nowrap text-charcoal sm:text-[1.45rem] sm:tracking-[0.14em]">
        LOOP <span className="font-normal text-rose-deep italic">&amp;</span> LILY
      </span>
    </Link>
  );
}
