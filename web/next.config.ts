import type { NextConfig } from "next";

// Where each backend service lives. Outside Docker these default to localhost;
// inside Docker the Dockerfile sets them to the compose service names (e.g. http://auth:4001).
const services = {
  auth: process.env.AUTH_URL || "http://localhost:4001",
  links: process.env.LINKS_URL || "http://localhost:4002",
  profile: process.env.PROFILE_URL || "http://localhost:4003",
  notification: process.env.NOTIFICATION_URL || "http://localhost:4004",
  report: process.env.REPORT_URL || "http://localhost:4005",
};

const nextConfig: NextConfig = {
  // Builds a small self-contained server for the Docker image.
  output: "standalone",

  // Instead of an API gateway: /api/<service>/<path> is forwarded to <service>/<path>.
  // Example: /api/links/go/3 -> http://localhost:4002/go/3
  async rewrites() {
    return Object.entries(services).map(([name, url]) => ({
      source: `/api/${name}/:path*`,
      destination: `${url}/:path*`,
    }));
  },

  // Tailwind CSS is compiled by this loader (the default from create-next-app).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
