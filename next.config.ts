import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hackathon safety net: never let a stray type error block the demo deploy.
  // Leave OFF during dev so `npm run typecheck` still surfaces real issues.
  // typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
