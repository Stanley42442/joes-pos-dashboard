import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  // Reuse prefetched RSC payloads for 30s (static) / 0s (dynamic) before re-fetching
  experimental: {
    staleTimes: {
      dynamic: 0,
      static: 180,
    },
  },
}

export default nextConfig
