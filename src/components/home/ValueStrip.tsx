import { Gift, Hand, Leaf, Package } from "lucide-react";

const values = [
  { icon: Hand, title: "Made by hand", text: "Every stitch hooked in our studio" },
  { icon: Leaf, title: "Natural yarns", text: "Soft cotton & recycled fibres" },
  { icon: Gift, title: "Gift-wrapped", text: "Tissue, ribbon & a handwritten note" },
  { icon: Package, title: "Small batches", text: "Limited runs, never mass-made" },
];

export default function ValueStrip() {
  return (
    <section aria-label="Why Loop & Lily" className="border-y border-cocoa/10 bg-cream-deep/60">
      <ul className="container-page grid grid-cols-2 gap-x-6 gap-y-8 py-10 lg:grid-cols-4">
        {values.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream text-cocoa shadow-soft">
              <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg leading-tight font-semibold text-charcoal">{title}</p>
              <p className="mt-0.5 text-sm text-cocoa">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
