import type { NextConfig } from 'next';
import { basePath } from './lib/base-path';

const nextConfig: NextConfig = {
  basePath,
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'upload.wikimedia.org', pathname: '/wikipedia/commons/**' }],
  },
};

export default nextConfig;
