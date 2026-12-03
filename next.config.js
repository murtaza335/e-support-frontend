/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";

/** @type {import("next").NextConfig} */
const config = {
  output: 'standalone',
  // Development only: proxy /v2/* so auth cookies belong to localhost.
  async rewrites() {
    if (process.env.NODE_ENV === 'production') return [];
    // Full base the /v2 prefix maps to: ".../v2" for the real server, or a bare
    // local backend such as http://localhost:3001 (which has no /v2 prefix).
    const target = (process.env.V2_PROXY_TARGET ?? 'https://esupport.nust.edu.pk/v2').replace(/\/$/, '');
    return [{ source: '/v2/:path*', destination: `${target}/:path*` }];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ia601307.us.archive.org',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'ui-avatars.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.clerk.dev',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'img.clerk.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default config;
