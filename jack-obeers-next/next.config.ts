import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A second build folder lets the preview-mode build sit next to the live-mode build for the tests.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Product photos come from the shop's Shopify files.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  images: { remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com" }] },
  // Safe browser protections. No script rules here on purpose: they could break checkout, Turnstile or the Google embeds.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
