import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // node:sqlite is a Node built-in; keep it external to the bundler.
  serverExternalPackages: [],
  compress: true, // Vercel serves Brotli/gzip at the edge
  images: { formats: ["image/avif", "image/webp"] }, // no photos yet (SVG Pip/icons); ready if added
  async redirects() {
    return [
      { source: "/learn", destination: "/learn/lessons", permanent: false },
      { source: "/learn/news", destination: "/learn/reading?tab=news", permanent: false },
    ];
  },
};

export default nextConfig;
