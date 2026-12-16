/** Security headers for every response. The content policy is enforced (since 2026-12-16: the admin error log held no
 *  violation from the site's own pages, only scripts injected by Facebook's in-app browser); violations are still logged at
 *  /api/csp and shown in the admin error log. CSP_ENFORCE=0 sends it in report-only mode again.
 *  Audio and images come from many publishers' servers (listed in /sources), so media and images allow any https origin;
 *  scripts, frames, forms and plugins are limited to this site and the two players it embeds. */
const dev = process.env.NODE_ENV !== 'production';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''} https://www.youtube.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: data: https:",
  "font-src 'self' data:",
  "connect-src 'self' https:",
  "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.tvquran.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'report-uri /api/csp',
].join('; ');
const common = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), payment=(), usb=(), microphone=(self), geolocation=(self), accelerometer=(self), gyroscope=(self), magnetometer=(self)' },
  { key: process.env.CSP_ENFORCE === '0' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', value: csp },
];
/** @type {import('next').NextConfig} */
export default {
  transpilePackages: ['@noor/prayer-engine', '@noor/islamic-core'],
  poweredByHeader: false,
  serverExternalPackages: ['@resvg/resvg-js'],
  outputFileTracingIncludes: { '/api/og/athar/[slug]': ['./src/assets/fonts/*'] },
  async headers() {
    return [
      // The «آية اليوم» widget is made to be embedded on other sites; every other page may only be framed by this site.
      { source: '/embed/:path*', headers: common },
      { source: '/((?!embed/).*)', headers: [...common, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    ];
  },
  async redirects() { return [{ source: '/screen', destination: '/display', permanent: true }, { source: '/favicon.ico', destination: '/icon-192.png', permanent: false }]; },
};
