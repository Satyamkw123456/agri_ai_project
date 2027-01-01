import type { NextConfig } from 'next';

const remotePatterns: NonNullable<NextConfig['images']>['remotePatterns'] = [
  { protocol: 'https', hostname: 'images.unsplash.com' },
  { protocol: 'https', hostname: '**.unsplash.com' },
  { protocol: 'https', hostname: '**.amazonaws.com' },
  { protocol: 'https', hostname: '**.cloudfront.net' },
];

if (process.env.NODE_ENV !== 'production') {
  remotePatterns.push(
    { protocol: 'http', hostname: 'localhost' },
    { protocol: 'http', hostname: '127.0.0.1' }
  );
}

const nextConfig: NextConfig = {
  output: 'standalone',
  reactCompiler: true,
  images: {
    remotePatterns,
    unoptimized: false,
  },
};

export default nextConfig;
