import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

/** Union types limit the props to the designs that actually exist. */
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide transition duration-300 ease-out disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-charcoal text-cream shadow-soft hover:-translate-y-0.5 hover:bg-cocoa hover:shadow-lift",
  secondary: "bg-rose text-charcoal hover:-translate-y-0.5 hover:bg-rose-deep hover:text-cream",
  outline: "border border-charcoal/25 bg-transparent text-charcoal hover:border-charcoal hover:bg-charcoal hover:text-cream",
  ghost: "text-cocoa hover:bg-cocoa/8 hover:text-charcoal",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-6 text-sm",
  lg: "h-13 px-8 text-base",
};

/** Typed function that builds the class list, shared by <Button> and <ButtonLink>. */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = ""): string {
  return [base, variants[variant], sizes[size], extra].filter(Boolean).join(" ");
}

interface StyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
}

/** A <button> that accepts every normal button attribute plus our style props. */
export function Button({ variant, size, icon, className, children, type = "button", ...rest }: StyleProps & ComponentPropsWithoutRef<"button">) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}

/** A link styled as a button (navigation should be a link, not a button with onClick). */
export function ButtonLink({ variant, size, icon, className, children, ...rest }: StyleProps & ComponentPropsWithoutRef<typeof Link>) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
      {children}
      {icon}
    </Link>
  );
}
