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
    /** Nitidez melhor em cards e fundos em telas retina (padrão Next: 75). */
    qualities: [75, 92],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [256, 384, 512, 640, 750, 828, 1080, 1200],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "images.pexels.com", pathname: "/**" },
      { protocol: "https", hostname: "cdn.pixabay.com", pathname: "/**" },
    ],
  },
};

export default nextConfig;
