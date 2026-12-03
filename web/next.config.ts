import type { NextConfig } from "next"

const serverApiUrl = process.env.SERVER_API_URL ?? "http://localhost:4000"

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${serverApiUrl}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
