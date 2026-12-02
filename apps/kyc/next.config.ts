import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@platform/sdk"],
  eslint: { ignoreDuringBuilds: true }, // lint runs as its own pipeline step
};

export default nextConfig;
