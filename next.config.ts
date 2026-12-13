import type { NextConfig } from "next";

// Two builds from one repo:
//   web    -> normal serverful build for Vercel
//   mobile -> CAP_BUILD=1 static export consumed by Capacitor
const isCapBuild = process.env.CAP_BUILD === "1";

const nextConfig: NextConfig = {
  output: isCapBuild ? "export" : undefined,
  // With `output: "export"`, distDir is the final static directory. Pointing it
  // at `out` keeps the web `.next` build untouched and gives Capacitor `out/`.
  distDir: isCapBuild ? "out" : ".next",
  images: { unoptimized: isCapBuild },
};

export default nextConfig;
