import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components (the Next.js 16 rendering model): pages are prerendered by default,
  // and anything request-specific must be wrapped in <Suspense>.
  cacheComponents: true,
  partialPrefetching: true,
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
