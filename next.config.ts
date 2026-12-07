import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Keep tracing scoped to this repo even if a parent directory has a lockfile.
  outputFileTracingRoot: path.resolve(__dirname),
};

export default nextConfig;
