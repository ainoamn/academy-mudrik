import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['bcryptjs'],
  async rewrites() {
    return [
      { source: '/ADMIN', destination: '/admin' },
      { source: '/ADMIN/:path*', destination: '/admin/:path*' },
    ];
  },
};

export default nextConfig;
