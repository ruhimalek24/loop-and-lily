import { Clock, Mail, MapPin } from "lucide-react";
import type { Metadata } from "next";
import ContactSection from "@/components/contact/ContactSection";
import SectionHeading from "@/components/ui/SectionHeading";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, custom orders or wholesale enquiries: write to the Loop & Lily studio.",
};

const details = [
  { icon: Mail, title: "Email", text: "hello@loopandlily.example" },
  { icon: Clock, title: "Replies", text: "Within 2 working days" },
  { icon: MapPin, title: "Studio", text: "Visits by appointment only" },
];

export default function ContactPage() {
  return (
    <div className="container-page grid gap-14 py-12 md:py-16 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
      <div>
        <SectionHeading
          as="h1"
          eyebrow="Say hello"
          title={
            <>
              Let&rsquo;s make something <span className="text-rose-deep italic">lovely</span>
            </>
          }
          description="Questions about a piece, a custom colour, a wedding bouquet or a wholesale order: we read every message ourselves."
        />
        <ul className="mt-10 space-y-5">
          {details.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-center gap-4">
              <span className="flex size-12 items-center justify-center rounded-full bg-rose-soft text-rose-deep">
                <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs tracking-[0.16em] text-cocoa uppercase">{title}</p>
                <p className="text-charcoal">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-[2.5rem] bg-white/80 p-6 shadow-soft sm:p-10">
        {/* The interactive form is a Client Component; this page around it stays a Server Component. */}
        <ContactSection />
      </div>
    </div>
  );
}
