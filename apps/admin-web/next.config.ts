import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@chengta/shared", "@chengta/ui"],
  output: "standalone",
};

export default nextConfig;
