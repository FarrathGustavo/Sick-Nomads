import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /** Evita corrupção do React Client Manifest no dev (Windows / HMR). */
  experimental: {
    devtoolSegmentExplorer: false,
  },
  /** Cache em memória no dev — evita falhas de rename no OneDrive (Windows). */
  webpack: (config, { dev }) => {
    if (dev) {
      config.cache = { type: "memory" };
    }
    return config;
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "images.pexels.com", pathname: "/**" },
      { protocol: "https", hostname: "cdn.pixabay.com", pathname: "/**" },
    ],
  },
};

export default nextConfig;
