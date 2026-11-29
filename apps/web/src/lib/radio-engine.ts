/**
 * Virtual radio engine (pure functions, no I/O). A station is a playlist built from library keys; every listener computes
 * the same position on one shared timeline, so all hear the same recording at the same moment without any audio passing
 * through our server. Scheduled programmes replace the station's own playlist during their time slot (station time zone)
 * and continue from day to day, so a series advances one hour a day instead of restarting.
 */
import type { Order } from './radio-catalog';
export interface LibTrack { u: string; d: number; t?: string; by?: string; n?: number }
export interface Library { title: string; rights: string; tracks: LibTrack[] }
export type Libraries = Record<string, Library>;
export interface Track { u: string; d: number; title: string; by: string; key: string; rights: string }
export interface Block { id: number | string; title_ar: string; days: number[]; start_min: number; end_min: number; sources: string[]; play_order: Order; active?: boolean }
export const EPOCH = Date.UTC(2026, 0, 1); // the shared origin of every timeline

/** Small deterministic PRNG so a shuffle is the same for every listener. */
function rng(seed: string) { let h = 2166136261; for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1_000_000) / 1_000_000; }; }

/** Expands a source key: `mushaf:123#18` (one surah), `hisn:*`, `lessons:ar:*` (every matching library). */
export function expand(key: string, libs: Libraries, titles: (k: string, l: Library) => string, allowed: (rights: string) => boolean): Track[][] {
  const [base, surah] = key.split('#');
  const keys = base.endsWith(':*') ? Object.keys(libs).filter((k) => k.startsWith(base.slice(0, -1))).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : [base];
  const out: Track[][] = [];
  for (const k of keys) {
    const l = libs[k]; if (!l || !allowed(l.rights)) continue;
    const tr = l.tracks.filter((t) => t.d > 0 && (!surah || t.n === Number(surah))).map((t) => ({ u: t.u, d: t.d, title: t.t ?? (t.n ? `#${t.n}` : l.title), by: t.by ?? titles(k, l), key: k, rights: l.rights, n: t.n }) as Track & { n?: number });
    if (tr.length) out.push(tr);
  }
  return out;
}
/** Orders the expanded sources into one playlist. interleave: surah 1 by reciter A, surah 2 by reciter B… reverse: the same from An-Nas back. */
export function arrange(groups: (Track & { n?: number })[][], order: Order, seed: string): Track[] {
  if (!groups.length) return [];
  if (order === 'sequence') return groups.flat();
  if (order === 'shuffle') { const all = groups.flat(); const r = rng(seed); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all; }
  const numbered = groups.every((g) => g.every((t) => t.n));
  if (!numbered) { const out: Track[] = []; const m = Math.max(...groups.map((g) => g.length)); for (let i = 0; i < m; i++) for (const g of groups) if (g[i]) out.push(g[i]); return out; }
  const ns = order === 'reverse' ? Array.from({ length: 114 }, (_, i) => 114 - i) : Array.from({ length: 114 }, (_, i) => i + 1);
  const out: Track[] = []; let k = 0;
  // Each surah by the next reciter in turn; a full khatma takes 114 tracks, then the rotation shifts so surah 1 gets a new voice.
  for (let round = 0; round < groups.length; round++) for (const n of ns) { for (let tries = 0; tries < groups.length; tries++) { const g = groups[(k + tries) % groups.length]; const t = g.find((x) => x.n === n); if (t) { out.push(t); k = (k + tries + 1) % groups.length; break; } } }
  return out;
}
export const total = (p: Track[]) => p.reduce((a, t) => a + t.d, 0);
/** Where a timeline is at `pos` seconds (looping): the track, how far into it, and what comes next. */
export function at(p: Track[], pos: number, next = 3) {
  const len = total(p); if (!len) return null;
  let x = ((pos % len) + len) % len; let i = 0;
  while (x >= p[i].d) { x -= p[i].d; i = (i + 1) % p.length; }
  return { i, track: p[i], offset: x, left: p[i].d - x, next: Array.from({ length: Math.min(next, p.length - 1) }, (_, k) => p[(i + k + 1) % p.length]) };
}
/** Local weekday (0 = Sunday) and minute of the day in a time zone. */
export function local(now: number, tz: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now));
  const g = (t: string) => parts.find((x) => x.type === t)?.value ?? '0';
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
  return { dow, min: Number(g('hour')) * 60 + Number(g('minute')), sec: Number(g('second')) };
}
/** The programme on air now, if any, with seconds since it started today. */
export function activeBlock(blocks: Block[], now: number, tz: string) {
  const l = local(now, tz); const s = l.min * 60 + l.sec;
  for (const b of blocks) if (b.active !== false && b.days.includes(l.dow) && l.min >= b.start_min && l.min < b.end_min) return { block: b, into: s - b.start_min * 60 };
  return null;
}
/** Seconds into a programme's own timeline: earlier days' slots are added so a series continues where it stopped. */
export function blockPos(b: Block, into: number, now: number) {
  const days = Math.floor((now - EPOCH) / 86_400_000); const perWeek = Math.max(1, b.days.length);
  const aired = Math.floor((days * perWeek) / 7); // slots aired since the epoch (approximate is enough for continuity)
  return aired * (b.end_min - b.start_min) * 60 + into;
}
/** The next programmes after now (today and the following days), for the «coming up» list. */
export function upcoming(blocks: Block[], now: number, tz: string, n = 4) {
  const l = local(now, tz); const out: { block: Block; inMin: number }[] = [];
  for (let d = 0; d <= 7 && out.length < n; d++) {
    const dow = (l.dow + d) % 7;
    for (const b of [...blocks].filter((x) => x.active !== false && x.days.includes(dow)).sort((a, c) => a.start_min - c.start_min)) {
      const inMin = d * 1440 + b.start_min - l.min; if (inMin > 0) out.push({ block: b, inMin });
      if (out.length >= n) break;
    }
  }
  return out;
}

/* ---- Whole recordings at programme boundaries ----
 * A programme never cuts a recording: at its start time the surah (or lesson) already playing finishes first and the
 * programme follows; at its end, its last recording finishes, then the station resumes at the start of a recording.
 * Each slot depends on the one before it, so the slots are walked once from the epoch (and remembered); the result is
 * still a pure function of the clock and the schedule, so every listener hears the same moment. */
export interface Lists { key: string; regular: Track[]; block: (b: Block) => Track[] }
interface Slot { block: Block; start: number; end: number; delay: number; resume: number; before: number | null }
const raw = (t: number) => (t - EPOCH) / 1000;
const memo = new Map<string, Slot[]>();
/** Position on the station's own timeline at `t`, given when it last resumed after a programme (null: never). */
function regPos(L: Lists, resumed: number | null, t: number) {
  if (resumed == null) return raw(t); const w = at(L.regular, raw(resumed));
  return (w ? raw(resumed) - w.offset : raw(resumed)) + (t - resumed) / 1000;
}
/** A programme's own timeline, starting each slot at the beginning of a recording. */
function progPos(b: Block, list: Track[], x: number, t: number) { const p0 = blockPos(b, 0, t); const w = at(list, p0); return (w && w.offset > 0 ? p0 + w.left : p0) + x; }
function slots(L: Lists, blocks: Block[], tz: string, until: number): Slot[] {
  const live = blocks.filter((b) => b.active !== false && L.block(b).length);
  const id = `${L.key}|${tz}|${L.regular.length}|${JSON.stringify(live.map((b) => [b.id, b.days, b.start_min, b.end_min, b.sources, b.play_order]))}`;
  let out = memo.get(id); if (!out) { out = []; if (memo.size > 100) memo.clear(); memo.set(id, out); }
  if (!live.length) return out;
  let day = out.length ? Math.floor((out[out.length - 1].start - EPOCH) / 86_400_000) + 1 : 0;
  for (; EPOCH + day * 86_400_000 <= until + 86_400_000; day++) {
    const noon = EPOCH + day * 86_400_000 + 43_200_000; const l = local(noon, tz); const ds = noon - (l.min * 60 + l.sec) * 1000;
    for (const b of [...live].filter((x) => x.days.includes(l.dow)).sort((a, c) => a.start_min - c.start_min)) {
      const start = ds + b.start_min * 60_000, end = ds + b.end_min * 60_000; const prev = out[out.length - 1];
      if (prev && start < prev.resume) continue; // still finishing the previous programme's last recording
      const before = prev ? prev.resume : null; const w0 = at(L.regular, regPos(L, before, start)); const delay = w0 ? w0.left : 0;
      const dur = (end - start) / 1000; const list = L.block(b);
      const resume = delay >= dur ? start + delay * 1000 : end + (at(list, progPos(b, list, dur - delay, end))?.left ?? 0) * 1000;
      out.push({ block: b, start, end, delay, resume, before });
    }
  }
  return out;
}
/** What plays at `now`: the recording, how far into it, what follows, and the programme (if any). */
export function onAir(L: Lists, blocks: Block[], now: number, tz: string) {
  const all = slots(L, blocks, tz, now); let lo = 0, hi = all.length - 1, k = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (all[m].start <= now) { k = m; lo = m + 1; } else hi = m - 1; }
  const s = k >= 0 ? all[k] : null; const reg = (resumed: number | null) => at(L.regular, regPos(L, resumed, now));
  if (s && now < s.resume) {
    const list = L.block(s.block); const into = (now - s.start) / 1000;
    if (into < s.delay) { const w0 = reg(s.before)!; const wb = at(list, progPos(s.block, list, 0, s.start))!; return { track: w0.track, offset: w0.offset, next: [wb.track, ...wb.next].slice(0, 3), programme: null, upNext: s.block.title_ar, block: s.block }; }
    const w = at(list, progPos(s.block, list, into - s.delay, s.start))!;
    const after = now >= s.end ? at(L.regular, regPos(L, s.resume, s.resume)) : null;
    return { track: w.track, offset: w.offset, next: after ? [after.track, ...after.next].slice(0, 3) : w.next, programme: s.block.title_ar, upNext: null, block: s.block };
  }
  const w = reg(s ? s.resume : null); if (!w) return null;
  return { track: w.track, offset: w.offset, next: w.next, programme: null, upNext: null, block: null };
}
