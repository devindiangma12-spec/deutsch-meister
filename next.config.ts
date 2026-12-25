import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // node:sqlite is a Node built-in; keep it external to the bundler.
  serverExternalPackages: [],
  async redirects() {
    return [
      { source: "/learn", destination: "/learn/lessons", permanent: false },
      { source: "/learn/news", destination: "/learn/reading?tab=news", permanent: false },
    ];
  },
};

export default nextConfig;
