import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import { getProductSummaries } from "@/lib/catalog";
import { CatalogProvider } from "@/store/catalog-index";
import "./globals.css";

/*
 * ROOT LAYOUT – shared by every route in the app.
 * Next.js renders the page for the current URL and passes it in as `children`.
 * The header and footer live here, so they are rendered once and kept mounted while you
 * navigate between pages. Only the `children` part changes.
 */

// next/font downloads the fonts at build time and serves them from this site (no request to Google from the browser).
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const sans = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
});

export const metadata: Metadata = {
  title: {
    default: "Loop & Lily – Handmade Crochet Studio",
    // Child pages set `title: "Shop"` and get "Shop · Loop & Lily".
    template: "%s · Loop & Lily",
  },
  description: "Slow-made crochet bags, everlasting flowers, plushies, accessories and home decor, handmade in small batches.",
};

export const viewport: Viewport = {
  themeColor: "#FFF9F2",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Cached database read (see src/lib/catalog.ts): the cart and wishlist need the current catalogue.
  const products = await getProductSummaries();

  return (
    <html lang="en" className={`${display.variable} ${sans.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-charcoal focus:px-4 focus:py-2 focus:text-cream">
          Skip to content
        </a>
        <CatalogProvider products={products}>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </CatalogProvider>
      </body>
    </html>
  );
}
