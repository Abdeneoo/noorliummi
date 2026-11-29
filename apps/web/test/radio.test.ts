import { describe, expect, it } from 'vitest';
import { activeBlock, arrange, at, blockPos, expand, local, upcoming, type Libraries } from '../src/lib/radio-engine';
const libs: Libraries = {
  'mushaf:1': { title: 'A', rights: 'ih', tracks: [1, 2, 3].map((n) => ({ u: `a${n}`, d: 100, n })) },
  'mushaf:2': { title: 'B', rights: 'ih', tracks: [1, 2, 3].map((n) => ({ u: `b${n}`, d: 50, n })) },
  'series:x': { title: 'S', rights: 'amer', tracks: [{ u: 's1', d: 10, t: 'ep1' }] },
};
const ok = (r: string) => r !== 'amer';
const T = (k: string, l: { title: string }) => l.title;
describe('radio engine', () => {
  it('skips sources whose rights do not allow continuous play', () => { expect(expand('series:x', libs, T, ok)).toEqual([]); expect(expand('mushaf:*', libs, T, ok)).toHaveLength(2); });
  it('picks one surah with #n', () => { expect(expand('mushaf:1#2', libs, T, ok)[0].map((t) => t.u)).toEqual(['a2']); });
  it('interleaves reciters surah by surah', () => { const p = arrange(expand('mushaf:*', libs, T, ok), 'interleave', 's'); expect(p.slice(0, 3).map((t) => t.u)).toEqual(['a1', 'b2', 'a3']); });
  it('reverse starts from the last surah', () => { const p = arrange(expand('mushaf:1', libs, T, ok), 'reverse', 's'); expect(p.map((t) => t.u)).toEqual(['a3', 'a2', 'a1']); });
  it('shuffle is the same for every listener', () => { const a = arrange(expand('mushaf:*', libs, T, ok), 'shuffle', 'seed').map((t) => t.u); expect(arrange(expand('mushaf:*', libs, T, ok), 'shuffle', 'seed').map((t) => t.u)).toEqual(a); });
  it('finds the position on a looping timeline', () => {
    const p = arrange(expand('mushaf:1', libs, T, ok), 'sequence', 's');
    expect(at(p, 150)).toMatchObject({ i: 1, offset: 50, left: 50 }); expect(at(p, 350)).toMatchObject({ i: 0, offset: 50 });
  });
  it('local time and blocks follow the station time zone', () => {
    const now = Date.UTC(2026, 10, 29, 2, 10); // Sunday 05:10 in Riyadh
    expect(local(now, 'Asia/Riyadh')).toMatchObject({ dow: 0, min: 310 });
    const b = { id: 1, title_ar: 'صباح', days: [0], start_min: 300, end_min: 345, sources: [], play_order: 'sequence' as const };
    expect(activeBlock([b], now, 'Asia/Riyadh')).toMatchObject({ into: 600 });
    expect(activeBlock([b], now, 'Africa/Cairo')).toBeNull();
    expect(blockPos(b, 600, now)).toBeGreaterThan(600);
    expect(upcoming([b], now, 'Asia/Riyadh')[0].inMin).toBe(7 * 1440 - 10);
  });
});

import libsJson from '../src/data/radio/libraries.json';
import { RIGHTS, STATIONS } from '../src/lib/radio-catalog';
describe('station catalogue against the libraries', () => {
  const libs = libsJson as unknown as Libraries;
  const ok = new Set(RIGHTS.filter((r) => r.continuous && (r.status === 'verified' || r.status === 'open')).map((r) => r.key));
  const play = (src: string[]) => src.flatMap((x) => expand(x, libs, () => '', (r) => ok.has(r))).flat();
  it('every active station of our own has something licensed to play, and nothing pending', () => {
    for (const s of STATIONS.filter((x) => (x.kind ?? 'virtual') === 'virtual' && (x.status ?? 'active') === 'active')) {
      const t = play(s.sources); expect(t.length, s.slug).toBeGreaterThan(0);
      expect(t.every((x) => ok.has(libs[x.key]?.rights)), s.slug).toBe(true);
    }
  });
  it('Ahmed Amer series never play continuously until the owner agrees', () => {
    expect(ok.has('amer')).toBe(false);
    expect(play(['series:seerah'])).toHaveLength(0);
  });
  it('schedule blocks of active stations resolve (pending series blocks fall back to the station stream)', () => {
    const noor = STATIONS.find((s) => s.slug === 'noor')!;
    expect(play(noor.schedule!.find((b) => b.title_ar === 'أذكار الصباح')!.sources).length).toBeGreaterThan(5);
    expect(play(noor.schedule!.find((b) => b.title_ar === 'سورة الكهف')!.sources).length).toBeGreaterThan(0);
  });
  it('no track is shorter than 5 seconds or points to a removed album', () => {
    for (const [k, l] of Object.entries(libs)) expect(l.tracks.every((t) => t.d > 5) || k.startsWith('hisn:') || k === 'umrah' || k === 'qunut', k).toBe(true);
    expect(libs['mushaf:402401']).toBeUndefined();
  });
});

import { onAir, EPOCH as E0, type Block as B } from '../src/lib/radio-engine';
describe('programmes never cut a recording', () => {
  const T = (u: string, d: number) => ({ u, d, title: u, by: '', key: 'k', rights: 'ih' });
  const regular = Array.from({ length: 7 }, (_, i) => T(`r${i}`, 1000 + i * 137));
  const prog = [T('p1', 400), T('p2', 500)];
  const blk: B = { id: 1, title_ar: 'برنامج', days: [0, 1, 2, 3, 4, 5, 6], start_min: 600, end_min: 660, sources: ['x'], play_order: 'sequence' };
  const L = { key: 'test', regular, block: () => prog };
  const day = E0 + 40 * 86_400_000; const tz = 'UTC';
  it('is continuous second by second across the start, the end and the tail of a programme', () => {
    let prev = onAir(L, [blk], day + 9 * 3600_000, tz)!; let changes = 0;
    for (let t = day + 9 * 3600_000 + 1000; t < day + 13 * 3600_000; t += 1000) {
      const c = onAir(L, [blk], t, tz)!;
      if (c.track.u === prev.track.u) expect(Math.abs(c.offset - prev.offset - 1)).toBeLessThan(0.01);
      else { changes++; expect(prev.track.d - prev.offset).toBeLessThanOrEqual(1.001); expect(c.offset).toBeLessThan(1.001); }
      prev = c;
    }
    expect(changes).toBeGreaterThan(3);
  });
  it('the programme starts only after the recording in progress, and is announced', () => {
    const c = onAir(L, [blk], day + 10 * 3600_000 + 1000, tz)!;
    if (c.programme === null) { expect(c.upNext).toBe('برنامج'); expect(c.track.u.startsWith('r')).toBe(true); } else expect(c.track.u.startsWith('p')).toBe(true);
    expect(onAir(L, [blk], day + 10 * 3600_000 + 2100_000, tz)!.programme).toBe('برنامج');
  });
});
