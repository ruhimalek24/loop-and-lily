import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components (the Next.js 16 rendering model): pages are prerendered by default,
  // and anything request-specific must be wrapped in <Suspense>.
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Admin product photos may be up to 2 MB (checked again in src/lib/product-image-upload.ts);
      // the default Server Action body limit is 1 MB. 3 MB leaves room for the other form fields.
      bodySizeLimit: "3mb",
    },
  },
  turbopack: {
    // The parent Day6 folder contains another project with its own lockfile;
    // pin the root so Next.js doesn't treat that folder as this app's root.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
