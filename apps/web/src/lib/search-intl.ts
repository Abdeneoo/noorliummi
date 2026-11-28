import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SURAHS } from './quran';
import { ADHKAR, loadAdhkar } from './adhkar';

/** Search in the published translations: the Quran (QuranEnc / Saheeh International) and Hisn al-Muslim (IslamHouse, OpenDua).
 *  Literal word-prefix search over verbatim texts; nothing is generated. */
export type SLang = 'en' | 'tr' | 'id' | 'ur' | 'fr';
export const SLANGS: SLang[] = ['en', 'tr', 'id', 'ur', 'fr'];
export const ffold = (s: string) => ` ${s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().replace(/ı/g, 'i').normalize('NFKD').replace(/\p{M}/gu, '')
  .replace(/[ی]/g, 'ي').replace(/[ک]/g, 'ك').replace(/[ہۀە]/g, 'ه').replace(/\[\d+\]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
type Ay = { s: number; a: number; t: string; k: string };
type Dh = { c: number; title: string; t: string; ar: string; k: string };
const cacheQ = new Map<SLang, Ay[]>(); const cacheA = new Map<SLang, Promise<Dh[]>>();
const gen = (...p: string[]) => join(process.cwd(), 'src/generated', ...p);
function quran(l: SLang): Ay[] {
  if (cacheQ.has(l)) return cacheQ.get(l)!;
  const out: Ay[] = [];
  for (const s of SURAHS) {
    const f = l === 'en' ? gen('en/quran', `${s.index}.json`) : gen('tr', l, `${s.index}.json`); if (!existsSync(f)) continue;
    const j = JSON.parse(readFileSync(f, 'utf8')); const rows: { tr: string }[] = Array.isArray(j) ? j : j.ayat;
    rows.forEach((r, i) => { const t = String(r.tr ?? '').replace(/\[\d+\]/g, '').trim(); if (t) out.push({ s: s.index, a: i + 1, t, k: ffold(t) }); });
  }
  cacheQ.set(l, out); return out;
}
function adhkar(l: SLang): Promise<Dh[]> {
  let p = cacheA.get(l); if (p) return p;
  p = (async () => {
    const out: Dh[] = [];
    for (const c of ADHKAR) {
      const f = gen('adhkar-tr', l, `${c.id}.json`);
      if (existsSync(f)) { const ch = JSON.parse(readFileSync(f, 'utf8')) as { title: string; items: { ar: string; t: string }[] };
        for (const x of ch.items) if (x.t) out.push({ c: c.id, title: ch.title, t: x.t, ar: x.ar, k: ffold(`${ch.title} ${x.t}`) }); }
      else if (l === 'en') for (const d of (await loadAdhkar(c.id)).items as { t: string; en?: string }[]) if (d.en) out.push({ c: c.id, title: '', t: d.en, ar: d.t, k: ffold(d.en) });
    }
    return out;
  })();
  cacheA.set(l, p); return p;
}
export async function searchIntl(raw: string, l: SLang) {
  const terms = ffold(raw.slice(0, 100)).trim().split(' ').filter((t) => t.length >= 2).slice(0, 6);
  if (!terms.length || terms.join('').length < 3) return null;
  const hit = (k: string) => terms.every((t) => k.includes(` ${t}`));
  const Q = quran(l).filter((x) => hit(x.k)); const A = (await adhkar(l)).filter((x) => hit(x.k));
  const seen = new Set<string>(); const dh = A.filter((x) => { const id = `${x.c}|${x.t.slice(0, 60)}`; if (seen.has(id)) return false; seen.add(id); return true; });
  return { terms, ayatTotal: Q.length, ayat: Q.slice(0, 40).map(({ s, a, t }) => ({ s, a, t })), adhkarTotal: dh.length, adhkar: dh.slice(0, 30).map(({ c, title, t, ar }) => ({ c, title, t, ar })) };
}
/** Which translation languages a Latin or Urdu query is probably in: the asked language first, then the others that have results. */
export async function searchAllLangs(raw: string, first: SLang) {
  const res: { lang: SLang; r: NonNullable<Awaited<ReturnType<typeof searchIntl>>> }[] = [];
  for (const l of [first, ...SLANGS.filter((x) => x !== first)]) { const r = await searchIntl(raw, l); if (r && (r.ayatTotal || r.adhkarTotal)) res.push({ lang: l, r }); }
  return res;
}
