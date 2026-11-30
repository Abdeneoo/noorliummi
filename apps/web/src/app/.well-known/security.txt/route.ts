/** RFC 9116: where to report a security problem. Reports go through the site's own report form (no personal address is published). */
export const revalidate = 86400;
export function GET() {
  const base = (process.env.SITE_URL || 'https://noorliummi.io').replace(/\/$/, '');
  const exp = new Date(Date.now() + 330 * 86400_000).toISOString().slice(0, 10) + 'T00:00:00.000Z'; // refreshed daily, always about 11 months ahead
  const body = [`Contact: ${base}/report`, `Expires: ${exp}`, 'Preferred-Languages: ar, en', `Canonical: ${base}/.well-known/security.txt`, `Policy: ${base}/privacy`, ''].join('\n');
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
}
