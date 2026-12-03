"use client";
/*
 * Last-resort error page. error.tsx sits INSIDE the root layout, so it can't catch a failure in the root
 * layout itself (e.g. the database is down when the catalogue is loaded). This file replaces the whole page.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "4rem 1.5rem", textAlign: "center", background: "#FFF9F2", color: "#2B2522" }}>
        <h1 style={{ fontSize: "2rem" }}>Loop &amp; Lily is taking a short break</h1>
        <p>The store couldn&rsquo;t load right now. Please try again in a moment.</p>
        <button type="button" onClick={retry} style={{ marginTop: "1.5rem", padding: "0.75rem 1.5rem", borderRadius: "999px", border: "none", background: "#2B2522", color: "#FFF9F2", cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
