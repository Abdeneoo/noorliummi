import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { db } from './db';
import { RIGHTS, STATIONS, type Order } from './radio-catalog';
import { arrange, expand, onAir, upcoming, type Block, type Libraries, type Track } from './radio-engine';
import surahs from '@/generated/surahs.json';

/** Radio stations and schedules live in the database (admin console); the libraries of recordings in src/data/radio. */
export interface Station { id: number; slug: string; title_ar: string; title_en: string; about_ar: string; category: string; lang: string; kind: 'virtual' | 'external'; external_url: string;
  sources: string[]; play_order: Order; tz: string; status: string; rights_status: string; rights_note: string; sort: number; featured: boolean }
let LIBS: Libraries | null = null;
export function libraries(): Libraries {
  if (LIBS) return LIBS; const f = join(process.cwd(), 'src/data/radio/libraries.json');
  LIBS = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Libraries) : {}; return LIBS;
}
const SUR = surahs as { index: number; name: string; tname: string }[];
const RECITER = (title: string) => title.replace(/^المصحف (المرتل|المجود|المعلم)( بقصر المنفصل)? للقارئ /, '').replace(/\s*\[.*?\]\s*/g, ' ').trim();
const byline = (k: string, l: { title: string }) => (k.startsWith('mushaf:') ? RECITER(l.title) : k.startsWith('hisn:') || k === 'umrah' ? 'محمد جمعة — OpenDua' : k.startsWith('series:') ? 'أحمد عامر' : k === 'qunut' ? 'تلاوة (CC0)' : 'IslamHouse');

let seeded = false;
/** Writes the default stations, schedule and rights register once; after that the admin console owns them. */
export async function ensureRadioSeed() {
  if (seeded) return; const d = db();
  const n = await d.query<{ n: number }>('SELECT count(*)::int AS n FROM radio_stations');
  if (n.rows[0].n === 0) {
    let sort = 0;
    for (const s of STATIONS) {
      sort += 10;
      const r = await d.query<{ id: number }>(`INSERT INTO radio_stations (slug, title_ar, title_en, about_ar, category, lang, kind, external_url, sources, play_order, tz, status, rights_status, rights_note, sort, featured)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) ON CONFLICT (slug) DO NOTHING RETURNING id`,
        [s.slug, s.title_ar, s.title_en, s.about_ar, s.category, s.lang ?? 'ar', s.kind ?? 'virtual', s.external_url ?? '', JSON.stringify(s.sources), s.play_order, s.tz ?? 'Asia/Riyadh', s.status ?? 'active', s.rights_status ?? 'verified', s.rights_note ?? '', sort, !!s.featured]);
      const id = r.rows[0]?.id; if (!id) continue;
      for (const b of s.schedule ?? []) {
        const m = (x: string) => { const [h, mi] = x.split(':').map(Number); return h * 60 + mi; };
        await d.query('INSERT INTO radio_schedule (station_id, title_ar, days, start_min, end_min, sources, play_order) VALUES ($1,$2,$3,$4,$5,$6,$7)', [id, b.title_ar, b.days ?? [0, 1, 2, 3, 4, 5, 6], m(b.start), m(b.end), JSON.stringify(b.sources), b.play_order ?? 'sequence']);
      }
    }
  }
  for (const r of RIGHTS) await d.query(`INSERT INTO radio_rights (key, source, owner, url, license, license_url, verified_on, status, embed, live, continuous, rehost, download, modify, apps, ads, attribution, restrictions)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) ON CONFLICT (key) DO NOTHING`,
    [r.key, r.source, r.owner, r.url, r.license, r.license_url ?? '', r.verified_on, r.status, r.embed, r.live, r.continuous, r.rehost, r.download, r.modify, r.apps, r.ads, r.attribution, r.restrictions]);
  seeded = true;
}
let cache: { at: number; stations: Station[]; blocks: Map<number, Block[]>; allowed: Set<string>; broken: Set<string> } | null = null;
export const resetRadioCache = () => { cache = null; };
async function load() {
  if (cache && Date.now() - cache.at < 30_000) return cache;
  await ensureRadioSeed(); const d = db();
  const [st, bl, ri, br] = await Promise.all([
    d.query<Station>('SELECT id::int, slug, title_ar, title_en, about_ar, category, lang, kind, external_url, sources, play_order, tz, status, rights_status, rights_note, sort, featured FROM radio_stations ORDER BY sort, id'),
    d.query<Block & { station_id: number }>('SELECT id::int, station_id::int, title_ar, days, start_min, end_min, sources, play_order, active FROM radio_schedule'),
    d.query<{ key: string }>("SELECT key FROM radio_rights WHERE continuous AND status IN ('verified', 'open')"),
    d.query<{ url: string }>('SELECT url FROM radio_checks WHERE fails >= 3'),
  ]);
  const blocks = new Map<number, Block[]>(); for (const b of bl.rows) { const a = blocks.get(b.station_id) ?? []; a.push(b); blocks.set(b.station_id, a); }
  const allowed = new Set(ri.rows.map((r) => r.key)); const broken = new Set(br.rows.map((r) => r.url));
  // A programme whose recordings are not cleared for continuous play (e.g. awaiting the owner's consent) is left out of the schedule.
  for (const [sid, bs] of blocks) { const st0 = st.rows.find((x) => x.id === sid); blocks.set(sid, bs.filter((b) => b.active !== false && playlist(`${st0?.slug}#${b.id}`, b.sources, b.play_order, allowed, broken).length > 0)); }
  cache = { at: Date.now(), stations: st.rows, blocks, allowed, broken };
  return cache;
}
const playlists = new Map<string, Track[]>();
function playlist(key: string, sources: string[], order: Order, allowed: Set<string>, broken: Set<string>) {
  const k = `${key}|${order}|${sources.join(',')}|${[...allowed].sort().join(',')}|${broken.size}`; const c = playlists.get(k); if (c) return c;
  const groups = sources.flatMap((s) => expand(s, libraries(), byline, (r) => allowed.has(r))).map((g) => g.filter((t) => !broken.has(t.u)).map((t) => {
    const n = (t as Track & { n?: number }).n; return n ? { ...t, title: `سورة ${SUR[n - 1]?.name ?? n}` } : t; })).filter((g) => g.length);
  const p = arrange(groups, order, key); if (playlists.size > 200) playlists.clear(); playlists.set(k, p); return p;
}
const pub = (t: Track, offset = 0) => ({ src: t.u, title: t.title, by: t.by, d: Math.round(t.d), offset: Math.round(offset * 10) / 10, key: t.key });
/** What a station is playing now (or, with `after`, the recording that follows the one a listener just finished). */
export async function nowPlaying(slug: string, now = Date.now(), after?: string) {
  const c = await load(); const s = c.stations.find((x) => x.slug === slug); if (!s) return null;
  const base = { slug: s.slug, title_ar: s.title_ar, title_en: s.title_en, about_ar: s.about_ar, category: s.category, kind: s.kind, status: s.status, external_url: s.external_url, tz: s.tz, rights_status: s.rights_status };
  if (s.kind === 'external' || s.status !== 'active') return { ...base, live: false };
  const blocks = c.blocks.get(s.id) ?? [];
  const regular = playlist(s.slug, s.sources, s.play_order, c.allowed, c.broken);
  const L = { key: s.slug, regular, block: (b: Block) => playlist(`${s.slug}#${b.id}`, b.sources, b.play_order, c.allowed, c.broken) };
  const w = onAir(L, blocks, now, s.tz); if (!w) return { ...base, live: false, empty: true };
  let cur = pub(w.track, w.offset); let next = w.next.map((t) => pub(t)); const programme = w.programme; const upNext = w.upNext;
  if (after && after === w.track.u && w.next[0]) { cur = pub(w.next[0], 0); next = w.next.slice(1).map((t) => pub(t)); } // a listener whose file ended a moment early
  const p = regular;
  const up = upcoming(blocks, now, s.tz, 4).map((u) => ({ title_ar: u.block.title_ar, inMin: u.inMin, start_min: u.block.start_min, end_min: u.block.end_min, days: u.block.days }));
  return { ...base, live: true, programme, upNext, now: cur, next, upcoming: up, tracks: p.length, hours: Math.round(p.reduce((a, t) => a + t.d, 0) / 360) / 10, serverTime: now };
}
export async function stations() {
  const c = await load();
  return Promise.all(c.stations.filter((s) => s.status !== 'rejected' && s.status !== 'paused').map(async (s) => {
    const n = await nowPlaying(s.slug); return { slug: s.slug, title_ar: s.title_ar, title_en: s.title_en, about_ar: s.about_ar, category: s.category, lang: s.lang, kind: s.kind, status: s.status, featured: s.featured, external_url: s.external_url,
      live: !!n?.live, programme: n && 'programme' in n ? n.programme : null, now: n && 'now' in n ? n.now : null }; }));
}
export async function stationSchedule(slug: string) {
  const c = await load(); const s = c.stations.find((x) => x.slug === slug); if (!s) return [];
  return (c.blocks.get(s.id) ?? []).filter((b) => b.active !== false).sort((a, b) => a.start_min - b.start_min).map((b) => ({ title_ar: b.title_ar, days: b.days, start_min: b.start_min, end_min: b.end_min, tz: s.tz }));
}
/** Anonymous daily count per station (no IP, no identifiers). */
export async function countListen(slug: string) { await db().query('INSERT INTO radio_listens (station, n) VALUES ($1, 1) ON CONFLICT (day, station) DO UPDATE SET n = radio_listens.n + 1', [slug]).catch(() => undefined); }
/** Checks a few recordings per call (HEAD, then a 1-byte range) and records failures; three failures in a row take a file off air. */
export async function checkSome(limit = 25) {
  const libs = libraries(); const d = db();
  const all = [...new Set(Object.values(libs).flatMap((l) => l.tracks.map((t) => t.u)))].filter((u) => u.startsWith('https://'));
  const seen = await d.query<{ url: string; checked_at: Date }>('SELECT url, checked_at FROM radio_checks');
  const last = new Map(seen.rows.map((r) => [r.url, r.checked_at.getTime()]));
  const pick = all.sort((a, b) => (last.get(a) ?? 0) - (last.get(b) ?? 0)).slice(0, limit); let ok = 0;
  for (const u of pick) {
    const t0 = Date.now(); let code = 0;
    try { const r = await fetch(u, { method: 'GET', headers: { Range: 'bytes=0-0', 'User-Agent': 'NoorLiUmmi-radio-check/1.0' }, signal: AbortSignal.timeout(10_000) }); code = r.status; await r.body?.cancel(); } catch { code = 0; }
    const good = code === 200 || code === 206; if (good) ok++;
    await d.query(`INSERT INTO radio_checks (url, ok, http, ms, fails, last_ok, checked_at) VALUES ($1,$2,$3,$4,$5,$6,now())
      ON CONFLICT (url) DO UPDATE SET ok = $2, http = $3, ms = $4, fails = CASE WHEN $2 THEN 0 ELSE radio_checks.fails + 1 END, last_ok = CASE WHEN $2 THEN now() ELSE radio_checks.last_ok END, checked_at = now()`,
      [u, good, code, Date.now() - t0, good ? 0 : 1, good ? new Date() : null]);
  }
  resetRadioCache(); return { checked: pick.length, ok, total: all.length };
}
let lastAuto = 0; let autoRunning = false;
/** Background link monitoring: at most every 5 minutes, while people use the radio, check 10 more recordings (1-byte requests). */
export function maybeCheck() {
  if (autoRunning || Date.now() - lastAuto < 300_000) return; lastAuto = Date.now(); autoRunning = true;
  void checkSome(10).catch(() => undefined).finally(() => { autoRunning = false; });
}
