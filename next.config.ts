import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker image ships only .next/standalone (server.js + traced node_modules).
  output: "standalone",
  // Dev only: lets the app also open at 127.0.0.1, which keeps test data apart from localhost.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
