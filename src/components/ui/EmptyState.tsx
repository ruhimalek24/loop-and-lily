import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export default function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-[2rem] border border-dashed border-cocoa/25 bg-white/60 px-6 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-rose-soft text-rose-deep">
        <Icon size={26} strokeWidth={1.6} />
      </span>
      <h2 className="mt-6 font-display text-3xl font-medium text-charcoal">{title}</h2>
      <p className="mt-2 max-w-md text-cocoa">{description}</p>
      {action && <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
