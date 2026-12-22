import type { NextConfig } from 'next';

/** Next.js configuration for the customer-facing website. */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ['image/webp'],
  },
};

export default nextConfig;
