import type { NextConfig } from 'next';
import { basePath } from './lib/base-path';

const nextConfig: NextConfig = {
  basePath,
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
};

export default nextConfig;
