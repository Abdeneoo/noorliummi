'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import Icon from './Icon';
import ThemeToggle from './ThemeToggle';
import FontSize from './FontSize';
import SectionsGrid from './SectionsGrid';

type Lang = 'ar' | 'en';
type Item = { href: string; label: string; icon: string; match?: string[] };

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
    { href: '/en/tools', label: 'All sections', icon: 'grid', match: ['/en/tools', '/en/hifz', '/en/tasbeeh'] },
  ],
};
const SHORT: Record<Lang, Record<string, string>> = {
  ar: { '/prayer': 'الصلاة', '/sadaqah': 'الصدقة', '/sections': 'الأقسام', more: 'الأقسام' },
  en: { '/en/prayer': 'Prayer', '/en/sadaqah': 'Sadaqah', '/en/tools': 'Sections', more: 'Sections' },
};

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
  const ar = lang === 'ar';
  useEffect(() => { const on = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); location.href = document.documentElement.lang === 'ar' ? '/search' : '/en/search'; } }; document.addEventListener('keydown', on); return () => document.removeEventListener('keydown', on); }, []);
  return (
    <header className="site">
      <div className="wrap">
        <Link href={ar ? '/' : '/en'} className="brand" aria-label={ar ? 'نور لأمي — الرئيسية' : 'Noor Li Ummi — Home'}>
          <svg className="mark" viewBox="0 0 28 34" aria-hidden="true">
            <defs><radialGradient id="noorGlow" cx="50%" cy="55%" r="50%"><stop offset="0" stopColor="#F6E3B4" /><stop offset=".6" stopColor="#C6A66B" /><stop offset="1" stopColor="#A9853F" /></radialGradient></defs>
            <path className="mark-arch" d="M3 33V15.5C3 8.8 7.8 4 14 1.5 20.2 4 25 8.8 25 15.5V33" />
            <path className="mark-light" d="M14 11.5c2.6 3.2 3.9 5.6 3.9 7.7a3.9 3.9 0 0 1-7.8 0c0-2.1 1.3-4.5 3.9-7.7Z" fill="url(#noorGlow)" />
          </svg>
          <span className="wordmark">{ar ? 'نور لأمي' : 'Noor Li Ummi'}</span>
        </Link>
        <nav className="main" aria-label={ar ? 'التنقل الرئيسي' : 'Main'}>
          {NAV[lang].slice(1).map((it) => <Link key={it.href} href={it.href} aria-current={isActive(path, it) ? 'page' : undefined}><span className="full">{it.label}</span><span className="short">{SHORT[lang][it.href] ?? it.label}</span></Link>)}
        </nav>
        <div className="utils">
          <Link className="util-btn" href={ar ? '/search' : '/en/search'} aria-label={ar ? 'بحث (Ctrl+K)' : 'Search (Ctrl+K)'} title={ar ? 'بحث (Ctrl+K)' : 'Search (Ctrl+K)'} aria-current={path.startsWith('/search') ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          </Link>
          <Link className="util-btn acct" href="/account" aria-label={ar ? 'حسابي' : 'My account'} title={ar ? 'حسابي' : 'My account'} aria-current={path.startsWith('/account') ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" /></svg>
          </Link>
          <Link className="lang-switch" href={ar ? '/en' : '/'} lang={ar ? 'en' : 'ar'} hrefLang={ar ? 'en' : 'ar'} aria-label={ar ? 'English' : 'العربية'}><span className="full">{ar ? 'English' : 'العربية'}</span><span className="short">{ar ? 'EN' : 'ع'}</span></Link>
          <FontSize lang={lang} />
          <ThemeToggle lang={lang} />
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
    <nav className="tabbar" aria-label={lang === 'ar' ? 'التنقل السريع' : 'Quick navigation'}>
      {main.map((it) => (
        <Link key={it.href} href={it.href} aria-current={isActive(path, it) ? 'page' : undefined}>
          <Icon name={it.icon} /><span>{SHORT[lang][it.href] ?? it.label}</span>
        </Link>
      ))}
      <details ref={more}>
        <summary aria-label={SHORT[lang].more}><Icon name="grid" /><span>{SHORT[lang].more}</span></summary>
        <div className="more-sheet sx-sheet">
          <SectionsGrid lang={lang} compact />
          <div className="sx-sheet-foot">
            <Link href={lang === 'ar' ? '/sources' : '/en/sources'}>{lang === 'ar' ? 'المصادر' : 'Sources'}</Link>
            <Link href="/account">{lang === 'ar' ? 'حسابي' : 'Account'}</Link>
            <Link href={lang === 'ar' ? '/en' : '/'} lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'English' : 'العربية'}</Link>
          </div>
        </div>
      </details>
    </nav>
  );
}
