import { asbabFor } from './asbab';
import { loadLibSection } from './library';
import { loadSurah } from './quran';

/** Splits each book's section for a surah at «قوله تعالى …» and finds which ayah the quoted words belong to (exact consecutive words
 *  after removing diacritics). The book's words are kept as they are; only the segment boundaries are ours. Unmatched text stays with ayah 0. */
export interface AsbabSeg { ayah: number; book: 'lubab' | 'wahidi'; title: string; text: string }
const D = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
const norm = (s: string) => s.replace(D, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤ]/g, 'و').replace(/[ئ]/g, 'ي').replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim();
const squash = (s: string) => norm(s).replace(/[\sا]/g, '');
const cache = new Map<number, AsbabSeg[]>();
export async function asbabByAyah(surah: number): Promise<AsbabSeg[]> {
  if (cache.has(surah)) return cache.get(surah)!;
  const ayat = (await loadSurah(surah)).ayat.map((a) => ({ n: a.n, k: squash(a.t) }));
  const out: AsbabSeg[] = [];
  for (const ref of asbabFor(surah)) {
    const sec = await loadLibSection(ref.book, ref.i);
    const text = sec.blocks.map((b) => ('p' in b ? b.p : 'v' in b ? b.v : 'h' in b ? b.h : '')).filter(Boolean).join(' ');
    const parts = text.split(/(?=قوله تعالى)/);
    for (const part of parts) {
      let ayah = 0; const m = part.match(/^قوله تعالى:?\s*[{﴿(«"]?\s*([^}﴾)»".]{4,120})/);
      if (m) {
        const words = norm(m[1]).split(' ').filter((w) => w !== 'الايه' && w !== 'الايات').slice(0, 6);
        for (let n = Math.min(words.length, 5); n >= 2 && !ayah; n--) { const q = squash(words.slice(0, n).join(' ')); if (q.length < 4) continue; const hits = ayat.filter((a) => a.k.includes(q)); if (hits.length === 1) ayah = hits[0].n; }
      }
      const t = part.trim(); if (t) out.push({ ayah, book: ref.book, title: ref.title, text: t });
    }
  }
  cache.set(surah, out); return out;
}
