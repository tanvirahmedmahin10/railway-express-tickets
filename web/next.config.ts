import type { NextConfig } from "next";

const serverApiUrl = (process.env.SERVER_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /**
   * ARCH-A2: Keep browser API and Better Auth cookie requests same-origin
   * across both localhost and separate *.vercel.app client/server deployments.
   */
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${serverApiUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
