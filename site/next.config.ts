import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
  experimental: { globalNotFound: true },
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/paint/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    ];
  },
  async redirects() {
    return [
      { source: "/", destination: "/ar", permanent: false },
      // Any other single word, like /fr, is not a language we have.
      { source: "/:lang((?!(?:ar|en|_next)$)[^/.]+)", destination: "/ar", permanent: false },
    ];
  },
};

export default nextConfig;
