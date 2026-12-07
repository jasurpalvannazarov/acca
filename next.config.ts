import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Every app page is private and per-request (cookies, session), so Cache Components buys nothing here.
  cacheComponents: false,
  // AGENTS.md is the project's own agent contract; Next.js must not write into it.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Question import uploads files up to 2 MB through a Server Action (default limit is 1 MB).
    serverActions: { bodySizeLimit: "3mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
