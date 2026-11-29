import 'server-only';
import { albums, isContinuous, isHaramain, readers } from './ih-quran';
/**
 * One list of Quran reciters for the extension and the apps: MP3Quran's reciters (owner decision 26-11-2026: streamed
 * from mp3quran.net) and IslamHouse's continuous mushafs (written approval 26-11-2026), merged by reciter name.
 * Only continuous recitation: no teaching mushafs (verses repeated) and no translation albums.
 */
export interface Version { id: string; label: string; src: 'mq' | 'ih'; server?: string; album?: number; list?: number[]; hafs: boolean }
export interface Reciter { id: string; name: string; en: string; popular: number; versions: Version[] }
type M = { id: number; name: string; rewaya_id: number; server: string; surah_total: number; surah_list: string };
type R = { id: number; name: string; moshaf: M[] };
const get = async (lang: string) => {
  const r = await fetch(`https://www.mp3quran.net/api/v3/reciters?language=${lang}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('mp3quran'); return ((await r.json()) as { reciters: R[] }).reciters;
};
/** Best known reciters first (by order); matched on the normalized name. */
const POPULAR = ['مشاري', 'عبد الباسط', 'المنشاوي', 'الحصري', 'ماهر المعيقلي', 'السديس', 'سعود الشريم', 'سعد الغامدي', 'ياسر الدوسري', 'أحمد العجمي', 'ناصر القطامي',
  'فارس عباد', 'إدريس أبكر', 'محمد أيوب', 'علي الحذيفي', 'مصطفى إسماعيل', 'الشاطري', 'عبد الله الجهني', 'بندر بليله', 'هزاع البلوشي', 'خالد الجليل', 'منصور السالمي',
  'إسلام صبحي', 'محمد اللحيدان', 'عبد الله بصفر', 'محمد جبريل', 'محمود الطبلاوي', 'محمد رفعت', 'علي جابر', 'أبو بكر الشاطري', 'صلاح البدير', 'عبد الباري الثبيتي'];
const norm = (s: string) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْـ]/g, '').replace(/المصحف (المرتل|المجود)( بقصر المنفصل)? للقارئ /, '')
  .replace(/\s*(\[.*?\]|برواية.*|لعام.*)$/g, '').replace(/\b(بن|ابن)\s+/g, '').replace(/\s+/g, ' ').trim();
/** A loose key: first and last word of the normalized name («عبد X» counts as one word). */
const key = (s: string) => { const w = norm(s).replace(/عبد ال/g, 'عبدال').replace(/عبد /g, 'عبد').split(' ').filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : w[0] ?? ''; };
const BAD = /المعلم|ترجمة/;
const words = (s: string) => norm(s).replace(/عبد ال/g, 'عبدال').replace(/عبد /g, 'عبد').split(' ').filter(Boolean);
/** Popular when every word of the popular name is a word of the reciter's name. */
const rank = (name: string) => { const w = new Set(words(name)); const i = POPULAR.findIndex((p) => words(p).every((x) => w.has(x))); return i < 0 ? 999 : i; };
const display = (s: string) => s.replace(/\s*(\[.*?\]|برواية.*|لعام.*)$/g, '').replace(/^المصحف (المرتل|المجود)( بقصر المنفصل)? للقارئ /, '').trim();
let cache: { at: number; list: Reciter[] } | null = null;
export async function quranReciters(): Promise<Reciter[]> {
  if (cache && Date.now() - cache.at < 6 * 3600_000) return cache.list;
  const out: Reciter[] = []; const byKey = new Map<string, Reciter>();
  try {
    const [ar, en] = await Promise.all([get('ar'), get('eng')]); const enBy = new Map(en.map((r) => [r.id, r]));
    for (const r of ar) {
      const vs: Version[] = r.moshaf.filter((m) => /^https:\/\/[a-z0-9.-]*mp3quran\.net\//.test(m.server) && !BAD.test(m.name)).map((m) => ({
        id: `mq:${r.id}:${m.id}`, label: m.name.replace(/\s+-\s+/, ' · '), src: 'mq' as const, server: m.server, hafs: m.rewaya_id === 1,
        ...(m.surah_total < 114 ? { list: m.surah_list.split(',').map(Number).filter(Boolean) } : {}) }));
      if (!vs.length) continue;
      const rec: Reciter = { id: `mq${r.id}`, name: r.name.trim(), en: enBy.get(r.id)?.name.trim() ?? r.name, popular: rank(r.name), versions: vs };
      out.push(rec); byKey.set(key(r.name), rec);
    }
  } catch { /* MP3Quran unreachable: IslamHouse only */ }
  for (const a of albums().filter((x) => isContinuous(x) && x.files.length)) {
    const who = readers(a)[0] ?? a.title; const haram = isHaramain(a) && /^مصحف الحرم/.test(a.title);
    const label = haram ? a.title : `${(a.title.match(/برواية ([^\[]+)/)?.[1] ?? 'حفص عن عاصم').trim()} · ${/المجود/.test(a.title) ? 'مجوّد' : 'مرتل'} — دار الإسلام`;
    const v: Version = { id: `ih:${a.id}`, label, src: 'ih', album: a.id, hafs: !/برواية/.test(a.title) || /حفص/.test(a.title), ...(a.files.length < 114 ? { list: a.files.map((f) => f.n) } : {}) };
    const k = haram ? `haram:${a.title.includes('النبوي') ? 'madina' : 'makka'}` : key(who);
    let rec = byKey.get(k);
    if (!rec) { rec = { id: `ih${a.id}`, name: haram ? (a.title.includes('النبوي') ? 'مصاحف الحرم النبوي' : 'مصاحف الحرم المكي') : display(who), en: haram ? (a.title.includes('النبوي') ? 'The Prophet’s Mosque (Madinah)' : 'The Sacred Mosque (Makkah)') : '', popular: haram ? 0.5 : rank(who), versions: [] }; out.push(rec); byKey.set(k, rec); }
    rec.versions.push(v);
  }
  for (const r of out) r.versions.sort((a, b) => Number(b.hafs) - Number(a.hafs) || Number(/مرتل/.test(b.label)) - Number(/مرتل/.test(a.label)) || Number(a.src === 'ih') - Number(b.src === 'ih'));
  out.sort((a, b) => a.popular - b.popular || a.name.localeCompare(b.name, 'ar'));
  cache = { at: Date.now(), list: out }; return out;
}
