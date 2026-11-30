import BookResume from '@/components/BookResume';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LIBRARY, libBook } from '@/lib/library';
import { arDigits } from '@/lib/quran';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
/** Index labels only (the text of every section is untouched): a heading that is a bare number in the edition gets the section's own
 *  first words after it; a heading repeated by the next section is marked «تابع»; a very long heading is shortened with «…». */
const letters = (t: string) => t.replace(/[^\u0621-\u064A]/g, '');
function firstWords(book: string, i: number): string { try { const j = JSON.parse(readFileSync(join(process.cwd(), 'src/generated/library', book, `${i}.json`), 'utf8')) as { blocks?: { p?: string }[] }; const t = (j.blocks ?? []).map((b) => b.p ?? '').find((x) => x.trim().length > 12) ?? ''; const w = t.replace(/\s+/g, ' ').trim().split(' ').slice(0, 9).join(' '); return w ? `${w}…` : ''; } catch { return ''; } }
function label(book: string, s: { i: number; title: string }, prev?: { title: string }): string {
  let t = s.title.trim();
  if (/^\d+\s*-\s*$/.test(t) || t === '—') { const f = firstWords(book, s.i); t = f ? (t === '—' ? f : `${t} ${f}`) : t; }
  else if (prev && letters(prev.title) === letters(t)) t = `${t} (تابع)`;
  return t.length > 110 ? `${t.slice(0, 105).replace(/\s+\S*$/, '')}…` : t;
}
export const dynamicParams = false;
export function generateStaticParams() { return LIBRARY.map((b) => ({ book: b.key })); }
export async function generateMetadata({ params }: { params: Promise<{ book: string }> }): Promise<Metadata> { const b = libBook((await params).book); return { title: b?.ar ?? 'المكتبة' }; }
export default async function BookIndex({ params }: { params: Promise<{ book: string }> }) {
  const b = libBook((await params).book); if (!b) notFound();
  const groups: { g: string; items: typeof b.sections }[] = [];
  for (const s of b.sections) { const g = s.group ?? ''; if (!groups.length || groups[groups.length - 1].g !== g) groups.push({ g, items: [] }); groups[groups.length - 1].items.push(s); }
  return (
    <article style={{ maxWidth: 820, margin: '0 auto' }}>
      <header className="page-head"><p className="eyebrow">المكتبة</p><h1>{b.ar}</h1><p>{b.title_full && b.title_full !== b.ar ? `${b.title_full} — ` : ''}{b.author}</p><p className="meta" style={{ justifyContent: 'flex-start' }}><span>{b.edition.replace('الطبعة بدون طبعة', 'دون رقم طبعة')}</span></p></header>
      <BookResume slug={b.key} base="/library" label="أكمل من حيث توقفت: القسم" />
      {b.key === 'bidaya' && <p className="note">العناوين بين معقوفين من وضع محقق الطبعة، أُبقيت للتنقل. يعرض الكتاب أقوال المذاهب وأدلتها وأسباب اختلافها؛ ولا يُعدّ ما فيه فتوى من المنصة.</p>}
      {groups.map((gr, k) => (
        <section key={k} className="section">{gr.g && <h2>{gr.g}</h2>}
          <ul className="surah-list">{gr.items.map((s) => <li key={s.i}><Link href={`/library/${b.key}/${s.i}`}><span className="num">{arDigits(s.i)}</span><span><span className="nm">{b.key === 'adhkar-nawawi' ? `الصفحات ${s.title.split('–').map((x) => arDigits(Number(x))).join(' إلى ')}` : label(b.key, s, b.sections[b.sections.findIndex((x) => x.i === s.i) - 1])}</span>{s.n > 0 && <span className="sub">{arDigits(s.n)} حديثًا</span>}</span></Link></li>)}</ul>
        </section>
      ))}
    </article>
  );
}
