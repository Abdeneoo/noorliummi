'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import ThemeToggle from './ThemeToggle';
import FontSize from './FontSize';
import SectionsGrid from './SectionsGrid';

import { lp, NATIVE, samePage, SHORTNAME, switchPath, type UiLang, type XLang } from '@/lib/i18n';
type Lang = UiLang;
type Item = { href: string; label: string; icon: string; match?: string[] };

const XNAV: [string, string, string[] | undefined][] = [['', 'home', undefined], ['/quran', 'quran', ['/quran']], ['/prayer', 'prayer', ['/prayer', '/times']], ['/adhkar', 'adhkar', ['/adhkar']], ['/knowledge', 'knowledge', undefined], ['/sadaqah', 'sadaqah', undefined], ['/sections', 'grid', ['/sections', '/search']]];
function xnav(l: XLang, labels: string[]): Item[] { return XNAV.map(([p, icon, m], i) => ({ href: lp(l, p), label: labels[i], icon, match: m?.map((x) => `/${l}${x}`) })); }
/** The seven top-level sections from the brand guide. */
export const NAV: Record<Lang, Item[]> = {
  ar: [
    { href: '/', label: 'الرئيسية', icon: 'home' },
    { href: '/quran', label: 'القرآن', icon: 'quran', match: ['/quran'] },
    { href: '/prayer', label: 'الصلاة والأذان', icon: 'prayer', match: ['/prayer', '/times', '/adhan', '/mosques'] },
    { href: '/adhkar', label: 'الأذكار', icon: 'adhkar', match: ['/adhkar', '/situations'] },
    { href: '/duas', label: 'الأدعية', icon: 'heart', match: ['/duas'] },
    { href: '/fiqh', label: 'الفقه', icon: 'hadith', match: ['/fiqh'] },
    { href: '/knowledge', label: 'المعرفة', icon: 'knowledge', match: ['/knowledge', '/tafsir', '/hadith', '/names', '/mutashabihat', '/library', '/topics', '/prophets', '/lessons', '/hadeeth', '/books', '/series'] },
    { href: '/sadaqah', label: 'الصدقة الجارية', icon: 'sadaqah', match: ['/sadaqah', '/dedication', '/athar'] },
    { href: '/sections', label: 'كل الأقسام', icon: 'grid', match: ['/sections', '/tools', '/apps'] },
  ],
  en: [
    { href: '/en', label: 'Home', icon: 'home' },
    { href: '/en/quran', label: 'Quran', icon: 'quran', match: ['/en/quran'] },
    { href: '/en/prayer', label: 'Prayer & Adhan', icon: 'prayer', match: ['/en/prayer', '/en/times', '/en/adhan', '/en/mosques'] },
    { href: '/en/adhkar', label: 'Adhkar', icon: 'adhkar', match: ['/en/adhkar'] },
    { href: '/en/knowledge', label: 'Knowledge', icon: 'knowledge', match: ['/en/knowledge', '/en/names'] },
    { href: '/en/sadaqah', label: 'Sadaqah Jariyah', icon: 'sadaqah', match: ['/en/sadaqah', '/en/dedication'] },
    { href: '/en/sections', label: 'All sections', icon: 'grid', match: ['/en/sections', '/en/tools', '/en/hifz', '/en/tasbeeh'] },
  ],
  tr: xnav('tr', ['Ana Sayfa', "Kur'an", 'Namaz ve Ezan', 'Zikirler', 'İlim', 'Sadaka-i Cariye', 'Tüm bölümler']),
  id: xnav('id', ['Beranda', "Al-Qur'an", 'Salat & Azan', 'Zikir', 'Ilmu', 'Sedekah Jariyah', 'Semua bagian']),
  ur: xnav('ur', ['سرورق', 'قرآن', 'نماز اور اذان', 'اذکار', 'علم', 'صدقۂ جاریہ', 'تمام حصے']),
};
const SHORT: Record<Lang, Record<string, string>> = {
  ar: { '/prayer': 'الصلاة', '/sadaqah': 'الصدقة', '/sections': 'الأقسام', more: 'الأقسام' },
  en: { '/en/prayer': 'Prayer', '/en/sadaqah': 'Sadaqah', '/en/sections': 'Sections', more: 'Sections' },
  tr: { '/tr/prayer': 'Namaz', '/en/sadaqah': 'Sadaka', '/tr/sections': 'Bölümler', more: 'Bölümler' },
  id: { '/id/prayer': 'Salat', '/en/sadaqah': 'Sedekah', '/id/sections': 'Bagian', more: 'Bagian' },
  ur: { '/ur/prayer': 'نماز', '/en/sadaqah': 'صدقہ', '/ur/sections': 'حصے', more: 'حصے' },
};
const UI: Record<Lang, { home: string; main: string; search: string; account: string; quick: string; sources: string; lang: string }> = {
  ar: { home: 'نور لأمي — الرئيسية', main: 'التنقل الرئيسي', search: 'بحث (Ctrl+K)', account: 'حسابي', quick: 'التنقل السريع', sources: 'المصادر', lang: 'اللغة' },
  en: { home: 'Noor Li Ummi — Home', main: 'Main', search: 'Search (Ctrl+K)', account: 'My account', quick: 'Quick navigation', sources: 'Sources', lang: 'Language' },
  tr: { home: 'Noor Li Ummi — Ana Sayfa', main: 'Ana menü', search: 'Ara (Ctrl+K)', account: 'Hesabım', quick: 'Hızlı gezinme', sources: 'Kaynaklar', lang: 'Dil' },
  id: { home: 'Noor Li Ummi — Beranda', main: 'Menu utama', search: 'Cari (Ctrl+K)', account: 'Akun saya', quick: 'Navigasi cepat', sources: 'Sumber', lang: 'Bahasa' },
  ur: { home: 'نور لأمي — سرورق', main: 'مرکزی فہرست', search: 'تلاش (Ctrl+K)', account: 'میرا اکاؤنٹ', quick: 'فوری رسائی', sources: 'ماخذ', lang: 'زبان' },
};
const ORDER: Lang[] = ['ar', 'en', 'tr', 'id', 'ur'];
const CLOSE: Record<Lang, string> = { ar: 'إغلاق', en: 'Close', tr: 'Kapat', id: 'Tutup', ur: 'بند کریں' };
/** Language menu: the same page in every language that has it, else that language's home page. */
const HOMEWORD: Record<Lang, string> = { ar: 'الرئيسية', en: 'Home page', tr: 'Ana sayfa', id: 'Beranda', ur: 'سرورق' };
function LangMenu({ lang, path }: { lang: Lang; path: string }) {
  const ref = useRef<HTMLDetailsElement>(null); useCloseOnOutside(ref);
  const [open, setOpen] = useState(false);
  const keep = (l: Lang) => { try { const sec = location.protocol === 'https:' ? ';secure' : ''; document.cookie = `noor_lang=${l};path=/;max-age=31536000;samesite=lax${sec}`; document.cookie = `noor_pick=${l};path=/;max-age=31536000;samesite=lax${sec}`; } catch { /* ignore */ } };
  return (
    <details className="lang-menu" ref={ref} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary className="lang-switch" aria-label={UI[lang].lang} aria-haspopup="true" aria-expanded={open}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18" /></svg><span className="short">{SHORTNAME[lang]}</span></summary>
      <ul>{ORDER.map((l) => { const same = samePage(path, l); return <li key={l}><Link href={same ?? (l === 'ar' ? '/' : `/${l}`)} lang={l} hrefLang={l} aria-current={l === lang ? 'true' : undefined} onClick={() => keep(l)}>{NATIVE[l]}{!same && l !== lang ? <small className="lang-home"> · {HOMEWORD[l]}</small> : null}</Link></li>; })}</ul>
    </details>
  );
}

const AA: Record<Lang, string> = { ar: 'إعدادات العرض: حجم الخط والتباين والمظهر', en: 'Display settings: text size, contrast and theme', tr: 'Görünüm ayarları: yazı boyutu, kontrast ve tema', id: 'Pengaturan tampilan: ukuran teks, kontras, dan tema', ur: 'ڈسپلے کی ترتیبات: متن کا سائز، کنٹراسٹ اور تھیم' };
/** Text size, contrast and theme. On a wide screen they sit in the header as before; on a phone they fold behind one «Aa»
 *  button, so the header always fits the screen (it used to be wider than narrow phones and pushed the whole page sideways). */
function DisplayTools({ lang }: { lang: Lang }) {
  const ref = useRef<HTMLDivElement>(null); const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div className={`disp${open ? ' open' : ''}`} ref={ref}>
      <button type="button" className="util-btn aa" aria-label={AA[lang]} title={AA[lang]} aria-expanded={open} aria-controls="disp-pop" onClick={() => setOpen(!open)}><span aria-hidden="true">{rtlLang(lang) ? 'أ' : 'A'}<small>a</small></span></button>
      <div className="disp-pop" id="disp-pop"><FontSize lang={lang} /><ThemeToggle lang={lang} /></div>
    </div>
  );
}
const rtlLang = (l: Lang) => l === 'ar' || l === 'ur';

/** Closes an open <details> menu on a click/tap outside it, on Escape, or when the page scrolls. */
function useCloseOnOutside(ref: React.RefObject<HTMLDetailsElement | null>) {
  useEffect(() => {
    const close = () => { if (ref.current?.open) ref.current.open = false; };
    const onDown = (e: PointerEvent) => { if (ref.current?.open && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', onDown); document.addEventListener('keydown', onKey); window.addEventListener('scroll', close, { passive: true });
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); window.removeEventListener('scroll', close); };
  }, [ref]);
}

function isActive(path: string, it: Item) {
  if (!it.match) return path === it.href;
  return it.match.some((m) => path === m || path.startsWith(m + '/'));
}

export function SiteHeader({ lang }: { lang: Lang }) {
  const path = usePathname() || '/';
  const ar = lang === 'ar'; const u = UI[lang];
  useEffect(() => { const on = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); location.href = lp(lang, '/search'); } }; document.addEventListener('keydown', on); return () => document.removeEventListener('keydown', on); }, [lang]);
  return (
    <header className="site">
      <div className="wrap">
        <Link href={lp(lang, '')} className="brand" aria-label={u.home}>
          <svg className="mark" viewBox="0 0 28 34" aria-hidden="true">
            <defs><radialGradient id="noorGlow" cx="50%" cy="55%" r="50%"><stop offset="0" stopColor="#F6E3B4" /><stop offset=".6" stopColor="#C6A66B" /><stop offset="1" stopColor="#A9853F" /></radialGradient></defs>
            <path className="mark-arch" d="M3 33V15.5C3 8.8 7.8 4 14 1.5 20.2 4 25 8.8 25 15.5V33" />
            <path className="mark-light" d="M14 11.5c2.6 3.2 3.9 5.6 3.9 7.7a3.9 3.9 0 0 1-7.8 0c0-2.1 1.3-4.5 3.9-7.7Z" fill="url(#noorGlow)" />
          </svg>
          <span className="wordmark">{ar ? 'نور لأمي' : 'Noor Li Ummi'}</span>
        </Link>
        <nav className="main" aria-label={u.main}>
          {NAV[lang].slice(1).map((it) => <Link key={it.href} href={it.href} aria-current={isActive(path, it) ? 'page' : undefined}><span className="full">{it.label}</span><span className="short">{SHORT[lang][it.href] ?? it.label}</span></Link>)}
        </nav>
        <div className="utils">
          <Link className="util-btn" href={lp(lang, '/search')} aria-label={u.search} title={u.search} aria-current={path.endsWith('/search') ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          </Link>
          <Link className="util-btn acct" href={lang === 'en' ? '/en/account' : '/account'} aria-label={u.account} title={u.account} aria-current={/^(\/en)?\/account/.test(path) ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" /></svg>
          </Link>
          <LangMenu lang={lang} path={path} />
          <DisplayTools lang={lang} />
        </div>
      </div>
    </header>
  );
}

/** Mobile: four main sections + «المزيد» sheet with the rest. */
export function TabBar({ lang }: { lang: Lang }) {
  const path = usePathname() || '/';
  const more = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (more.current) more.current.open = false; }, [path]);
  useCloseOnOutside(more);
  const items = NAV[lang];
  const main = items.slice(0, 4);
  return (
    <nav className="tabbar" aria-label={UI[lang].quick}>
      {main.map((it) => (
        <Link key={it.href} href={it.href} aria-current={isActive(path, it) ? 'page' : undefined}>
          <Icon name={it.icon} /><span>{SHORT[lang][it.href] ?? it.label}</span>
        </Link>
      ))}
      <details ref={more}>
        <summary aria-label={SHORT[lang].more}><Icon name="grid" /><span>{SHORT[lang].more}</span></summary>
        <div className="more-sheet sx-sheet" role="dialog" aria-modal="true" aria-label={SHORT[lang].more}>
          <button type="button" className="sx-close" aria-label={CLOSE[lang]} onClick={() => { if (more.current) more.current.open = false; }}>✕</button>
          <SectionsGrid lang={lang} compact />
          <div className="sx-sheet-foot">
            <Link href={lang === 'ar' ? '/sources' : '/en/sources'}>{UI[lang].sources}</Link>
            <Link href={lang === 'en' ? '/en/account' : '/account'}>{UI[lang].account}</Link>
            {ORDER.filter((l) => l !== lang).map((l) => <Link key={l} href={switchPath(path, l)} lang={l}>{NATIVE[l]}</Link>)}
          </div>
        </div>
      </details>
    </nav>
  );
}
