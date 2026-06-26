import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Transpila el paquete del monorepo para consumirlo sin pre-build.
  transpilePackages: ['@manicap/shared'],
};

export default nextConfig;
