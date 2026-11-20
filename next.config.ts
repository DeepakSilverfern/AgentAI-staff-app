import withSerwistInit from '@serwist/next';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const socketTarget = (process.env.SOCKET_URL || process.env.API_URL || 'http://localhost:3000').replace(/\/+$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The dev-tools badge sits bottom-left, on top of the Home tab at phone width.
  devIndicators: false,
  // Socket.IO requests end in "/socket.io/?EIO=…"; the default trailing-slash redirect would break them.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    // The browser opens the socket on this app's origin, so phones on the LAN, HTTPS and tunnels work.
    // Production nginx proxies /socket.io/ to the backend directly (with websocket upgrade).
    // Socket.IO only answers on "/socket.io/" (with the slash), which `:path*` would drop when empty.
    return [
      { source: '/socket.io/', destination: `${socketTarget}/socket.io/` },
      { source: '/socket.io/:path+', destination: `${socketTarget}/socket.io/:path+` },
    ];
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const withSerwist = withSerwistInit({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  // The offline page is part of the app shell; it holds no personal data.
  additionalPrecacheEntries: [{ url: '/offline', revision: process.env.SW_REVISION ?? `${Date.now()}` }],
  // Dev builds change on every save; test the worker with `pnpm build && pnpm start`.
  disable: process.env.NODE_ENV === 'development',
});

export default withSerwist(withNextIntl(nextConfig));
