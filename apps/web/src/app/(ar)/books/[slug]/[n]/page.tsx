import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BookLangSwitch from '@/components/BookLangSwitch';
import BookResume from '@/components/BookResume';
import { BOOK_LANGS, bookList, bookMeta, chapter } from '@/lib/books';
export const dynamicParams = false;
export const generateStaticParams = () => bookList().flatMap((b) => Array.from({ length: b.chapters }, (_, i) => ({ slug: b.slug, n: String(i + 1) })));
export async function generateMetadata({ params }: { params: Promise<{ slug: string; n: string }> }): Promise<Metadata> { const p = await params; const c = chapter(p.slug, Number(p.n)); const b = bookMeta(p.slug); return { title: c && b ? `${c.title} — ${b.title}` : 'كتاب' }; }
export default async function Chap({ params }: { params: Promise<{ slug: string; n: string }> }) {
  const p = await params; const n = Number(p.n); const b = bookMeta(p.slug); const c = chapter(p.slug, n); if (!b || !c) notFound();
  const last = b.chapters.length;
  return (
    <article className="reader book" style={{ maxWidth: 820 }}>
      <BookResume slug={b.slug} n={n} />
      <nav className="crumbs" aria-label="مسار الصفحة"><Link href="/knowledge">المعرفة</Link><span aria-hidden="true">‹</span><Link href="/books">كتب مختارة</Link><span aria-hidden="true">‹</span>{last > 1 ? <Link href={`/books/${b.slug}`}>{b.title}</Link> : <span>{b.title}</span>}</nav>
      <header><h1 style={{ fontSize: '1.5rem' }}>{c.title}</h1>
        <p className="meta"><span>{b.author}</span><span>الفصل {n.toLocaleString('ar-EG')} من {last.toLocaleString('ar-EG')}</span></p></header>
      {last > 1 && <details className="book-toc-fold"><summary>فهرس الكتاب ({last.toLocaleString('ar-EG')} فصلًا)</summary><ol>{b.chapters.map((x) => <li key={x.n}>{x.n === n ? <strong aria-current="page">{x.title}</strong> : <Link href={`/books/${b.slug}/${x.n}`}>{x.title}</Link>}</li>)}</ol></details>}
      {b.langs.length > 0 && <BookLangSwitch langs={b.langs} />}
      <div className="book-body">{c.blocks.map((x, i) => {
        const T = x.tag === 'h2' ? 'h2' : x.tag === 'h3' ? 'h3' : x.tag === 'h4' ? 'h4' : 'p';
        return <div key={i} className={`blk blk-${T}`}><T lang="ar" className="ar">{x.ar}</T>{(Object.keys(x.tr) as (keyof typeof BOOK_LANGS)[]).map((l) => <div key={l} className="he-tr bk-tr" data-l={l} lang={l} dir={BOOK_LANGS[l].dir} hidden>{x.tr[l]}</div>)}</div>;
      })}</div>
      <nav className="pager">{n > 1 ? <Link className="btn ghost" href={`/books/${b.slug}/${n - 1}`}>الفصل السابق</Link> : <span />}{last > 1 ? <Link className="btn ghost" href={`/books/${b.slug}`}>الفهرس</Link> : <Link className="btn ghost" href="/books">كل الكتب</Link>}{n < last ? <Link className="btn ghost" href={`/books/${b.slug}/${n + 1}`}>الفصل التالي</Link> : <span />}</nav>
    </article>
  );
}
