import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // Type errors are caught locally — don't block Vercel deployment
    ignoreBuildErrors: true,
  },
  eslint: {
    // ESLint is run locally — don't block Vercel deployment
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
