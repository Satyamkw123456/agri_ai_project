import type { NextConfig } from 'next';

const isMobileExport = process.env.BUILD_TARGET === 'mobile';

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
  // Dual-mode build:
  // - Default web deployment: standalone SSR server (includes web-only /admin portal)
  // - Capacitor mobile build (BUILD_TARGET=mobile): static export in /out (farmer-only)
  output: isMobileExport ? 'export' : 'standalone',
  trailingSlash: isMobileExport ? true : false,
  reactCompiler: true,
  images: {
    remotePatterns,
    unoptimized: isMobileExport ? true : false,
  },
};

export default nextConfig;
