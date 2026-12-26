import type { NextConfig } from "next";

/** Where the browser reaches the backend: through this app, so its session cookies are first-party. */
const BACKEND_PREFIX = "/be";
/** The backend's default local port, for `npm run dev` without BACKEND_URL. */
const DEFAULT_BACKEND_URL = "http://localhost:8080";
const BACKEND_PROXY_TIMEOUT_MS = 5 * 60 * 1000;

const nextConfig: NextConfig = {
  // Docker image ships only .next/standalone (server.js + traced node_modules).
  output: "standalone",
  // Dev only: lets the app also open at 127.0.0.1, which keeps test data apart from localhost.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Requests to the backend through the /be rewrite wait up to 30 s by default; AI (a whole book scan) takes longer.
    proxyTimeout: BACKEND_PROXY_TIMEOUT_MS,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL ?? DEFAULT_BACKEND_URL;
    return [{ source: `${BACKEND_PREFIX}/:path*`, destination: `${backendUrl}/:path*` }];
  },
};

export default nextConfig;
