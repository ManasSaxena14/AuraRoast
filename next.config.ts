import type { NextConfig } from 'next';

/**
 * Sent on every response. Deliberately conservative: nothing here can break a
 * page (no CSP to drift out of sync with GSAP, Leaflet tiles and the OAuth
 * redirect), and each line closes a real hole.
 */
const SECURITY_HEADERS = [
  // Stops a browser guessing a JSON or text response is HTML and running it.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Nobody can frame the checkout and trick a tap onto "Place order".
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  // Order numbers live in URLs; other sites only ever see our origin.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Geolocation stays available to our own checkout ("nearest bar"); the
  // sensors we never use are off for everything, embeds included.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), payment=(), usb=(), geolocation=(self)' },
  // Our pages get their own browsing-context group, so a page we open (or one
  // that opens us) cannot reach into this window. `allow-popups` keeps any
  // sign-in popup able to report back; Google sign-in here is a redirect.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
];

/** Photographs and brand icons have fixed names under public/, so they are
    cached for a day and served stale while revalidating for a week — long
    enough that repeat visits never refetch them, short enough that a
    replaced file reaches everyone within a day. */
const STATIC_ASSET_CACHE = [
  { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // No `X-Powered-By: Next.js` — there is no reason to advertise the stack.
  poweredByHeader: false,
  // A stray lockfile higher up the disk made Next guess the wrong workspace
  // root; this project is its own root.
  turbopack: { root: process.cwd() },
  experimental: {
    optimizePackageImports: ['gsap', 'lenis'],
    // Styles ship inside the HTML: no render-blocking stylesheet request
    // before first paint.
    inlineCss: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      { source: '/img/:path*', headers: STATIC_ASSET_CACHE },
      {
        source: '/:file(favicon.svg|favicon.ico|icon-192.png|icon-512.png|icon-maskable-512.png|apple-touch-icon.png|logo.svg|logo-light.svg|logo-mark.svg|logo-mark-light.svg|site.webmanifest)',
        headers: STATIC_ASSET_CACHE,
      },
      {
        // The hero frames live at fixed names (001.webp…) under public/, so they
        // are NOT content-addressed — `immutable` would strand a re-render in
        // every cache for a year with no busting lever. Revalidate instead.
        source: '/hero/:path*',
        headers: [{
          key: 'Cache-Control',
          value: 'public, max-age=3600, stale-while-revalidate=86400, must-revalidate',
        }],
      },
    ];
  },
};

export default nextConfig;
