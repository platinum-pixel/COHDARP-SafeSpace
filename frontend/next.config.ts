import type { NextConfig } from 'next';
import { resolveApiBaseUrl } from '../src/lib/api-url';

const apiBaseUrl = resolveApiBaseUrl(
  process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL,
  process.env.NODE_ENV === 'production'
);

const nextConfig: NextConfig = {
  output: 'standalone',
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/api/auth/:path*',
          destination: `${apiBaseUrl}/auth/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
