"use client"; // Error boundaries must be Client Components (they catch errors while the page runs in the browser).

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";

/*
 * error.tsx – if anything below the root layout throws while rendering, this UI replaces the broken part
 * of the page. The header and footer keep working. `retry` re-renders the failed segment.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error); // In a real store this would go to an error-reporting service.
  }, [error]);

  return (
    <section className="container-page flex flex-col items-center py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-4 font-display text-5xl font-medium text-charcoal">We dropped a stitch.</h1>
      <p className="mt-4 max-w-md text-lg text-cocoa">Sorry, this page didn&rsquo;t load properly. Please try again in a moment.</p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Button onClick={retry} icon={<RotateCcw size={16} />}>
          Try again
        </Button>
        <ButtonLink href="/" variant="outline">
          Back home
        </ButtonLink>
      </div>
    </section>
  );
}
