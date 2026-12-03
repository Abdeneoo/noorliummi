import 'server-only';
import { QD, note } from './duas';
import { isHadith, loadSection } from './hadith';
import { HADITH_BOOKS, hadithRef, splitHadithRef } from './athar-name';
import type { AtharItem } from './athar';

/** Duas and hadiths an athar page may show: only texts already published on the site, shown word for word with their source. */
const plain = (t: string) => t.replace(/\(\(|\)\)/g, '').replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
const short = (t: string, n = 110) => (t.length > n ? `${t.slice(0, n)}…` : t);
export interface Pick { kind: 'dua' | 'hadith'; ref: number; label: string; group: string }
export interface Resolved { kind: 'dua' | 'hadith'; ref: number; text: string; source: string }

let cache: Pick[] | null = null;
export async function pickList(): Promise<Pick[]> {
  if (cache) return cache;
  const out: Pick[] = QD.duas.map((d) => ({ kind: 'dua' as const, ref: d.n, label: short(plain(d.text)), group: d.kind === 'quran' ? 'أدعية من القرآن' : 'أدعية من السنة' }));
  for (const [i, [book, title]] of HADITH_BOOKS.entries()) {
    const list = await loadSection(book, 1).catch(() => []);
    for (const h of list) if (isHadith(h)) out.push({ kind: 'hadith', ref: hadithRef(i, h.n), label: short(h.t), group: title });
  }
  cache = out; return out;
}
export async function resolvePicks(items: AtharItem[]): Promise<Resolved[]> {
  const out: Resolved[] = [];
  for (const it of items) {
    if (it.kind === 'dua') { const d = QD.duas.find((x) => x.n === it.ref); if (d) out.push({ kind: 'dua', ref: it.ref, text: plain(d.text), source: d.notes.map(note).join(' · ') }); }
    else if (it.kind === 'hadith') {
      const { book, title, n } = splitHadithRef(it.ref); if (!book) continue;
      const h = (await loadSection(book, 1).catch(() => [])).find((x) => isHadith(x) && x.n === n);
      if (h && isHadith(h)) out.push({ kind: 'hadith', ref: it.ref, text: h.t, source: `${title} — الحديث ${n.toLocaleString('ar-EG')}` });
    }
  }
  return out;
}
