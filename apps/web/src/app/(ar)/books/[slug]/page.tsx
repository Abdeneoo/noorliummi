import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import BookResume from '@/components/BookResume';
import { BOOK_LANGS, bookList, bookMeta } from '@/lib/books';
export const dynamicParams = false;
export const generateStaticParams = () => bookList().map((b) => ({ slug: b.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { return { title: bookMeta((await params).slug)?.title ?? 'كتاب' }; }
export default async function Book({ params }: { params: Promise<{ slug: string }> }) {
  const b = bookMeta((await params).slug); if (!b) notFound();
  if (b.chapters.length === 1) redirect(`/books/${b.slug}/1`); // a one-chapter book opens straight on its text
  return (
    <article style={{ maxWidth: 860, margin: '0 auto' }}>
      <header className="page-head"><p className="eyebrow"><Link href="/books">كتب مختارة</Link></p><h1>{b.title}</h1><p>{b.author}</p></header>
      <BookResume slug={b.slug} />
      <ol className="surah-list book-toc">{b.chapters.map((c) => <li key={c.n}><Link href={`/books/${b.slug}/${c.n}`}><span><span className="nm">{c.title}</span></span></Link></li>)}</ol>
    </article>
  );
}
