import path from "path";
import type { NextConfig } from "next";
import { fileURLToPath } from "url";

const root = path.dirname(fileURLToPath(import.meta.url));
const yjs = path.join(root, "node_modules/yjs");

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  reactStrictMode: false,
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  turbopack: {
    resolveAlias: {
      yjs,
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      yjs,
    };
    return config;
  },
};

export default nextConfig;
