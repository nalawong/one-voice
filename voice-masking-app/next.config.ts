import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    serverComponentsExternalPackages: [],
  },
  // Allow external access
  async rewrites() {
    return [];
  },
};

export default nextConfig;
