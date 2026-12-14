import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  devIndicators: false,
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  serverExternalPackages: ["firebase-admin", "unpdf"],
  outputFileTracingIncludes: {
    "/api/resume/download": ["./public/resume/**/*.pdf"],
    "/api/chat": ["./public/resume/**/*.pdf"],
  },
  experimental: { optimizePackageImports: ["lucide-react"] },
};
export default config;
