/** Interface languages. Arabic and English cover the whole site; Turkish, Indonesian and Urdu cover the pages listed in XPAGES and
 *  link to the English page for everything else. Interface wording for tr/id/ur awaits review by native speakers; religious texts
 *  (Quran, adhkar, hadith, fiqh) are only ever shown from published translations, never translated by the site. */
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
  if (l === 'en') return `/en${path}`;
  return path === '' || XPAGES.some((p) => path === p || path.startsWith(`${p}/`)) ? `/${l}${path}` : `/en${path}`;
}
/** The same page in another language, from the current path. */
export function switchPath(path: string, to: UiLang): string {
  const m = /^\/(en|tr|id|ur)(?=\/|$)/.exec(path); const neutral = m ? path.slice(m[0].length) : path === '/' ? '' : path;
  if (to === 'ar') return neutral || '/';
  return neutral === '' || XPAGES.some((p) => neutral === p || neutral.startsWith(`${p}/`)) ? `/${to}${neutral}` : `/${to}`;
}
export function pick<T>(m: Record<UiLang, T>, l: UiLang): T { return m[l]; }
