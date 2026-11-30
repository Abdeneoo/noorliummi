import type { Metadata } from 'next';
import Link from 'next/link';
import { og } from '@/lib/og-page';
import Icon from '@/components/Icon';
import SectionsGrid from '@/components/SectionsGrid';
import { samePage } from '@/lib/i18n';
import { SECTIONS } from '@/lib/sections';
export const metadata: Metadata = { title: 'All sections', description: 'Every section of Noor Li Ummi on one page, with the language each one is available in.', openGraph: og('/en/sections', 'en', 'All sections') };
/** The same directory as the Arabic «كل الأقسام»: first what exists in English, then every other section, marked as Arabic. */
export default function Sections() {
  const inEnglish = new Set(SECTIONS.en.flatMap((g) => g.items.map((i) => i.href)));
  const arabicOnly = SECTIONS.ar.map((g) => ({ ...g, items: g.items.filter((i) => !samePage(i.href, 'en') && !inEnglish.has(i.href)) })).filter((g) => g.items.length);
  return (
    <article>
      <header className="page-head"><h1>All sections</h1><p>Pick what you need. Sections marked <span className="sx-lang" lang="ar">العربية</span> are in Arabic only for now.</p></header>
      <SectionsGrid lang="en" />
      <h2 style={{ marginTop: 28 }}>More sections, in Arabic</h2>
      <div className="sx">{arabicOnly.map((g) => (
        <section key={g.id} className="sx-group" aria-labelledby={`sxa-${g.id}`}><h3 id={`sxa-${g.id}`} lang="ar" dir="rtl">{g.title}</h3>
          <ul>{g.items.map((it) => <li key={it.href}><Link href={it.href} className="sx-tile" hrefLang="ar"><span className="sx-ico"><Icon name={it.icon} /></span><span className="sx-t"><strong lang="ar" dir="rtl">{it.title}</strong><small><span className="sx-lang" lang="ar">العربية</span></small></span></Link></li>)}</ul>
        </section>))}</div>
    </article>
  );
}
