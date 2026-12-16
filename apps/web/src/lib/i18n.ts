/** Interface languages. Arabic and English cover the whole site; Turkish, Indonesian and Urdu cover the pages listed in XPAGES and
 *  link to the English page for everything else. Interface wording for tr/id/ur awaits review by native speakers; religious texts
 *  (Quran, adhkar, hadith, fiqh) are only ever shown from published translations, never translated by the site. */
import { BOOK_CHAPTERS, ROUTES } from './routes.gen';
export type UiLang = 'ar' | 'en' | 'tr' | 'id' | 'ur';
export type XLang = 'tr' | 'id' | 'ur';
export const XLANGS: XLang[] = ['tr', 'id', 'ur'];
export const isX = (l: string): l is XLang => l === 'tr' || l === 'id' || l === 'ur';
export const rtl = (l: UiLang) => l === 'ar' || l === 'ur';
export const NATIVE: Record<UiLang, string> = { ar: 'العربية', en: 'English', tr: 'Türkçe', id: 'Bahasa Indonesia', ur: 'اردو' };
export const SHORTNAME: Record<UiLang, string> = { ar: 'ع', en: 'EN', tr: 'TR', id: 'ID', ur: 'UR' };
export const LOCALE: Record<UiLang, string> = { ar: 'ar-EG', en: 'en-GB', tr: 'tr-TR', id: 'id-ID', ur: 'ur-PK' };
export const XPAGES = ['/prayer', '/times', '/adhkar', '/sections', '/search', '/quran', '/umrah', '/fiqh', '/books'];
/** A language-neutral path ('' for home, '/prayer', '/adhkar/27') in the visitor's language. */
export function lp(l: UiLang, path: string): string {
  if (l === 'ar') return path || '/';
  const own = samePage(path || '/', l); if (own) return own;
  if (l !== 'en') { const en = samePage(path || '/', 'en'); if (en) return en; }
  return hasPage('ar', path) ? path || '/' : `/${l}`;
}
/** The language a link built by lp() really lands on (for the small «English» / «العربية» badge beside it). */
export function landsIn(l: UiLang, path: string): UiLang { const h = lp(l, path); const m = /^\/(en|tr|id|ur)(?=\/|$)/.exec(h); return (m?.[1] as UiLang) ?? 'ar'; }
/** Does this language-neutral path ('' for home) exist as a page in that language? Checked against the generated route list. */
export function hasPage(l: UiLang, neutral: string): boolean {
  const segs = (neutral || '').split('/');
  // a book or one of its chapters: only those that language really has
  if (segs[1] === 'books' && (segs.length === 3 || segs.length === 4)) {
    const n = BOOK_CHAPTERS[l]?.[segs[2]];
    if (!n) return false;
    if (segs.length === 3) return true;
    const c = Number(segs[3]);
    return Number.isInteger(c) && c >= 1 && c <= n;
  }
  return ROUTES[l].some((r) => { const rs = r.split('/'); return rs.length === segs.length && rs.every((x, i) => x === '*' || x === segs[i]); });
}
/** Pages whose address differs between languages (tr/id/ur have no separate tools page: their tools are on «all sections»). */
const ALIAS: Partial<Record<UiLang, Record<string, string>>> = { tr: { '/tools': '/sections' }, id: { '/tools': '/sections' }, ur: { '/tools': '/sections' } };
/** The same page in another language, from the current path — or null when that language has no such page. */
export function samePage(path: string, to: UiLang): string | null {
  const m = /^\/(en|tr|id|ur)(?=\/|$)/.exec(path); const neutral = m ? path.slice(m[0].length) : path === '/' ? '' : path;
  const n = ALIAS[to]?.[neutral] ?? neutral;
  if (!hasPage(to, n)) return null;
  return to === 'ar' ? n || '/' : `/${to}${n}`;
}
/** The same page in another language when it exists there, else that language's home page. Never a page that is not there. */
export function switchPath(path: string, to: UiLang): string { return samePage(path, to) ?? (to === 'ar' ? '/' : `/${to}`); }
export function pick<T>(m: Record<UiLang, T>, l: UiLang): T { return m[l]; }
