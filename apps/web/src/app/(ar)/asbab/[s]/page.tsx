import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { og } from '@/lib/og-page';
import { asbabByAyah } from '@/lib/asbab-ayah';
import { SURAHS, loadSurah, arDigits } from '@/lib/quran';
export const revalidate = 86400;
export async function generateMetadata({ params }: { params: Promise<{ s: string }> }): Promise<Metadata> { const s = Number((await params).s); const m = SURAHS[s - 1]; return m ? { title: `أسباب نزول سورة ${m.name}`, openGraph: og(`/asbab/${s}`, 'ar', `أسباب نزول سورة ${m.name}`) } : {}; }
export default async function AsbabSurah({ params }: { params: Promise<{ s: string }> }) {
  const s = Number((await params).s); const m = SURAHS[s - 1]; if (!m) notFound();
  const segs = await asbabByAyah(s); if (!segs.length) notFound();
  const { ayat } = await loadSurah(s);
  const nums = [...new Set(segs.filter((x) => x.ayah).map((x) => x.ayah))].sort((a, b) => a - b); const rest = segs.filter((x) => !x.ayah);
  return (
    <article style={{ maxWidth: 860, margin: '0 auto' }}>
      <header className="page-head"><p className="eyebrow"><Link href="/asbab">أسباب النزول</Link></p><h1>سورة {m.name}</h1>
        <p>الروايات كما في الكتابين، مرتبة على الآيات حيث ذكر المؤلف الآية. فيها الصحيح والضعيف كما أوردها المؤلفان.</p></header>
      <nav className="chips" aria-label="الآيات">{nums.map((n) => <a key={n} href={`#a${n}`}>{arDigits(n)}</a>)}{rest.length > 0 && <a href="#other">روايات عامة</a>}</nav>
      {nums.map((n) => (
        <section key={n} id={`a${n}`} className="card" style={{ marginTop: 14 }}>
          <p lang="ar" style={{ fontFamily: 'var(--font-quran)', fontSize: '1.3rem', lineHeight: 2.2, margin: 0 }}>{ayat[n - 1]?.t} ﴿{arDigits(n)}﴾</p>
          {segs.filter((x) => x.ayah === n).map((x, i) => <div key={i} style={{ marginTop: 10 }}><p className="eyebrow" style={{ margin: 0 }}>{x.title}</p><p style={{ lineHeight: 2, margin: '4px 0 0' }}>{x.text}</p></div>)}
          <p className="note" style={{ margin: '8px 0 0' }}><Link href={`/quran/${s}#a${n}`}>الآية في المصحف</Link> · <Link href={`/tafsir/${s}#a${n}`}>التفسير</Link></p>
        </section>))}
      {rest.length > 0 && <section id="other" className="section"><h2>روايات عامة في السورة</h2>{rest.map((x, i) => <div key={i} className="card" style={{ marginBottom: 10 }}><p className="eyebrow" style={{ margin: 0 }}>{x.title}</p><p style={{ lineHeight: 2, margin: '4px 0 0' }}>{x.text}</p></div>)}</section>}
    </article>
  );
}
