import { NextResponse, type NextRequest } from 'next/server';
import { kidGate } from '@/lib/family-rules';
/**
 * 1) Child mode: a device holding a child-session cookie can reach only the child area (/kids and /api/kids). Every other page is sent
 *    back to /kids and every other API answers 403. What the child may open inside that area is checked against the database there.
 * 2) Canonical link (HTTP Link header) for every page, built from SITE_URL without the query string.
 * 3) Language: on the first visit to the home page (no noor_lang cookie yet), the browser's own language list decides where it
 *    lands — Arabic if Arabic is anywhere in the list, else /tr, /id or /ur for those languages, else /en. The choice is kept in
 *    the noor_lang cookie (the primary language, which also picks translations), so a visitor who switches language is never moved again.
 *    No IP address or location lookup is used.
 * 4) Until the owner approves launch (NOOR_PUBLIC=1), every response also carries X-Robots-Tag: noindex.
 */
const HOMES: Record<string, string> = { tr: '/tr', id: '/id', ur: '/ur' };
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse/i;
/** Primary language from Accept-Language, by weight. */
export function browserLang(al: string | null): { lang: string; ar: boolean } {
  const list = (al ?? '').split(',').map((p) => { const [tag, ...ps] = p.trim().split(';'); const q = Number(ps.find((x) => x.trim().startsWith('q='))?.trim().slice(2) ?? 1);
    return { l: (tag ?? '').toLowerCase().split('-')[0], q: Number.isFinite(q) ? q : 1 }; }).filter((x) => /^[a-z]{2,3}$/.test(x.l)).sort((a, b) => b.q - a.q);
  return { lang: list[0]?.l ?? 'ar', ar: !list.length || list.some((x) => x.l === 'ar') };
}
const YEAR = 60 * 60 * 24 * 365;

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (req.cookies.has('noor_kid')) {
    const g = kidGate(path);
    if (g === 'deny') return NextResponse.json({ error: 'غير متاح في وضع الطفل.' }, { status: 403 });
    if (g === 'redirect') { // behind the proxy req.url is the internal address, so the public host comes from the forwarded headers
      const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host; const proto = req.headers.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
      return NextResponse.redirect(`${proto}://${host}/kids`);
    }
  }
  const known = req.cookies.get('noor_lang')?.value;
  if (!known && req.method === 'GET' && !path.startsWith('/api/') && !BOT.test(req.headers.get('user-agent') ?? '')) {
    const seg = path.split('/')[1];
    if (path === '/') {
      const b = browserLang(req.headers.get('accept-language'));
      if (!b.ar) {
        const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host; const proto = req.headers.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
        const r = NextResponse.redirect(`${proto}://${host}${HOMES[b.lang] ?? '/en'}${req.nextUrl.search}`, 307);
        r.cookies.set('noor_lang', b.lang, { path: '/', maxAge: YEAR, sameSite: 'lax' }); r.headers.set('Vary', 'Accept-Language, Cookie'); r.headers.set('Cache-Control', 'private, no-store');
        return r;
      }
      const res0 = NextResponse.next(); res0.cookies.set('noor_lang', 'ar', { path: '/', maxAge: YEAR, sameSite: 'lax' }); res0.headers.set('Vary', 'Accept-Language, Cookie'); return withHeaders(path, res0);
    }
    if (seg === 'en' || seg === 'tr' || seg === 'id' || seg === 'ur') { const res1 = NextResponse.next(); res1.cookies.set('noor_lang', seg, { path: '/', maxAge: YEAR, sameSite: 'lax' }); return withHeaders(path, res1); }
  }
  const res = NextResponse.next();
  if (path.startsWith('/api/')) return res;
  return withHeaders(path, res);
}
function withHeaders(path: string, res: NextResponse) {
  const base = (process.env.SITE_URL || 'https://staging.noorliummi.io').replace(/\/$/, '');
  res.headers.set('Link', `<${base}${path}>; rel="canonical"`);
  if (process.env.NOOR_PUBLIC !== '1' || path.startsWith('/kids')) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}
export const config = { matcher: ['/((?!_next/|audio/|brand/|fonts/|favicon|sw.js|manifest|icon|apple-touch).*)'] };
