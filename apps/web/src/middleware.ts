import { NextResponse, type NextRequest } from 'next/server';
import { kidGate } from '@/lib/family-rules';
/**
 * 1) Child mode: a device holding a child-session cookie can reach only the child area (/kids and /api/kids). Every other page is sent
 *    back to /kids and every other API answers 403. What the child may open inside that area is checked against the database there.
 * 2) Canonical link (HTTP Link header) for every page, built from SITE_URL without the query string.
 * 3) Language: the site always opens in Arabic. The home page never follows the browser's language; a visitor changes language from
 *    the menu, and only that explicit choice (the noor_pick cookie) brings them back to their language's home page next time.
 *    noor_lang keeps the language last read (it also picks translations). No IP address or location lookup is used.
 * 4) Until the owner approves launch (NOOR_PUBLIC=1), every response also carries X-Robots-Tag: noindex.
 */
const HOMES: Record<string, string> = { en: '/en', tr: '/tr', id: '/id', ur: '/ur' };
/** Primary language from Accept-Language, by weight. Kept for translation defaults; it never moves the visitor. */
export function browserLang(al: string | null): { lang: string; ar: boolean } {
  const list = (al ?? '').split(',').map((p) => { const [tag, ...ps] = p.trim().split(';'); const q = Number(ps.find((x) => x.trim().startsWith('q='))?.trim().slice(2) ?? 1);
    return { l: (tag ?? '').toLowerCase().split('-')[0], q: Number.isFinite(q) ? q : 1 }; }).filter((x) => /^[a-z]{2,3}$/.test(x.l)).sort((a, b) => b.q - a.q);
  return { lang: list[0]?.l ?? 'ar', ar: !list.length || list.some((x) => x.l === 'ar') };
}
/** Where the home page sends a visitor: only an explicit earlier choice of another language moves them; everyone else gets Arabic. */
export function homeTarget(pick: string | undefined): string | null { return pick && HOMES[pick] ? HOMES[pick] : null; }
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
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host; const proto = req.headers.get('x-forwarded-proto') ?? (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https');
  const ck = { path: '/', maxAge: YEAR, sameSite: 'lax' as const, secure: proto === 'https' };
  if (req.method === 'GET' && path === '/') {
    const to = homeTarget(req.cookies.get('noor_pick')?.value);
    if (to) { const r = NextResponse.redirect(`${proto}://${host}${to}${req.nextUrl.search}`, 307); r.headers.set('Cache-Control', 'private, no-store'); r.headers.set('Vary', 'Cookie'); return r; }
  }
  const known = req.cookies.get('noor_lang')?.value;
  if (!known && req.method === 'GET' && !path.startsWith('/api/')) {
    const seg = path.split('/')[1]; const l = seg === 'en' || seg === 'tr' || seg === 'id' || seg === 'ur' ? seg : path === '/' ? 'ar' : null;
    if (l) { const res1 = NextResponse.next(); res1.cookies.set('noor_lang', l, ck); return withHeaders(path, res1); }
  }
  const res = NextResponse.next();
  if (path.startsWith('/api/')) return res;
  return withHeaders(path, res);
}
function withHeaders(path: string, res: NextResponse) {
  const base = (process.env.SITE_URL || 'https://staging.noorliummi.io').replace(/\/$/, '');
  res.headers.set('Link', `<${base}${path}>; rel="canonical"`);
  // The home page answers differently by the language cookie (a chosen language is sent to its own home), so a browser must
  // ask every time instead of showing a stored Arabic copy to someone who chose English.
  if (path === '/') { res.headers.set('Cache-Control', 'private, no-cache'); res.headers.set('Vary', 'Cookie'); }
  if (process.env.NOOR_PUBLIC !== '1' || path.startsWith('/kids')) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}
export const config = { matcher: ['/((?!_next/|audio/|brand/|fonts/|favicon|sw.js|manifest|icon|apple-touch).*)'] };
