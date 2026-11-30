import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SURAHS, arDigits, loadSurah } from '@/lib/quran';
import { POS, featureLabels, rootArabic } from '@/lib/morph';

export const dynamicParams = false;
/** Long surahs are split into pages of 30 ayat (al-Baqarah on one page was 3.3 MB): /quran/2/words, /quran/2/words/2, … */
const PER = 30;
const pagesOf = (ayahs: number) => Math.max(1, Math.ceil(ayahs / PER));
export function generateStaticParams() { return SURAHS.flatMap((s) => [{ n: String(s.index), p: [] as string[] }, ...Array.from({ length: pagesOf(s.ayas) - 1 }, (_, i) => ({ n: String(s.index), p: [String(i + 2)] }))]); }
export async function generateMetadata({ params }: { params: Promise<{ n: string; p?: string[] }> }): Promise<Metadata> {
  const q = await params; const s = SURAHS[Number(q.n) - 1]; const pg = Number(q.p?.[0] ?? 1); return { title: s ? `كلمات سورة ${s.name}${pg > 1 ? ` — صفحة ${pg}` : ''}` : 'كلمات القرآن' };
}
type W = { p: string; r: string; f: string[]; pre: string[]; suf: string[] };
const PNG_AR: Record<string, string> = { '1S': 'للمتكلم', '1P': 'للمتكلمين', '2MS': 'للمخاطب', '2FS': 'للمخاطبة', '2D': 'للمخاطبَين', '2MP': 'للمخاطبين', '2FP': 'للمخاطبات', '3MS': 'للغائب', '3FS': 'للغائبة', '3D': 'للغائبَين', '3MP': 'للغائبين', '3FP': 'للغائبات' };
const sufLabel = (x: string) => { const [t, png] = x.split(':'); return t === 'PRON' ? `ضمير متصل${png && PNG_AR[png] ? ` ${PNG_AR[png]}` : ''}` : POS[t] ?? t; };

export default async function Words({ params }: { params: Promise<{ n: string; p?: string[] }> }) {
  const q = await params; const n = Number(q.n); if (!Number.isInteger(n) || n < 1 || n > 114) notFound();
  const pg = q.p?.length ? Number(q.p[0]) : 1; if ((q.p?.length ?? 0) > 1 || !Number.isInteger(pg) || pg < 1) notFound();
  const [{ meta, ayat }, morph] = await Promise.all([loadSurah(n), import(`@/generated/morph/${n}.json`).then((m) => m.default as Record<string, W[] | null>)]);
  const pages = pagesOf(ayat.length); if (pg > pages || (pg === 1 && q.p?.length)) notFound();
  const shown = ayat.slice((pg - 1) * PER, pg * PER); const href = (x: number) => (x === 1 ? `/quran/${n}/words` : `/quran/${n}/words/${x}`);
  return (
    <article className="reader">
      <header><h1>كلمات سورة {meta.name}</h1><div className="meta"><span>نوع كل كلمة وجذرها وخصائصها</span>{pages > 1 && <span>الآيات {arDigits(shown[0].n)}–{arDigits(shown[shown.length - 1].n)} · صفحة {arDigits(pg)} من {arDigits(pages)}</span>}</div></header>
      {pages > 1 && <nav className="chips" aria-label="صفحات السورة" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginBottom: 12 }}>{Array.from({ length: pages }, (_, i) => <Link key={i} href={href(i + 1)} className={i + 1 === pg ? 'chip on' : 'chip'} aria-current={i + 1 === pg ? 'page' : undefined}>{arDigits((i * PER) + 1)}–{arDigits(Math.min(ayat.length, (i + 1) * PER))}</Link>)}</nav>}
      <ol className="tafsir-list">
        {shown.map((a) => {
          const words = a.t.split(' '); const m = morph[a.n];
          return (
            <li key={a.n} id={`a${a.n}`} className="card">
              <p className="meta"><span>الآية {arDigits(a.n)}</span></p>
              {!m ? <><p lang="ar" className="ayat">{a.t}</p><p className="note">تقسيم الكلمات في نصنا يختلف عن المدوّنة في هذه الآية، فلا نعرض تحليلها حتى لا ننسب لكلمة تحليل غيرها.</p></> : (
                <table className="words">
                  <tbody>
                    {words.map((w, i) => {
                      const x = m[i]; const root = rootArabic(x.r);
                      return (
                        <tr key={i}>
                          <th scope="row" lang="ar">{w}</th>
                          <td><strong>{POS[x.p] ?? x.p}</strong>{root && <> · الجذر: <span lang="ar">{root}</span></>}
                            {[...featureLabels(x.f, x.p), ...x.pre.map((t) => `سابقة: ${POS[t] ?? t}`), ...x.suf.map((t) => `لاحقة: ${sufLabel(t)}`)].length > 0 &&
                              <div className="note" style={{ margin: 0 }}>{[...featureLabels(x.f, x.p), ...x.pre.map((t) => `سابقة: ${POS[t] ?? t}`), ...x.suf.map((t) => `لاحقة: ${sufLabel(t)}`)].join('، ')}</div>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </li>
          );
        })}
      </ol>
      <nav className="pager">{pg > 1 ? <Link className="btn ghost" href={href(pg - 1)}>الآيات السابقة</Link> : <span />}<Link className="btn ghost" href={`/quran/${n}`}>رجوع إلى السورة</Link>{pg < pages ? <Link className="btn ghost" href={href(pg + 1)}>الآيات التالية</Link> : <span />}</nav>
    </article>
  );
}
