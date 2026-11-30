// The desktop app's religious and time logic (WINDOWS_HANDOFF §10): prayer times against the site's API for three cities
// (real responses of https://noorliummi.io saved on 2026-11-29 in test/fixtures), the voluntary-fast rules, and the
// tray's next-prayer line. Runs on ui/dist (`pnpm test` syncs it first), the same files the app loads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dist = new URL('../ui/dist/', import.meta.url);
const { timesFor, clock, fastReason, hijri, PRAYERS } = await import(new URL('lib/engine.js', dist));
const { nextPrayer, nextLine, left, sitePath, linkTarget } = await import(new URL('tray-logic.js', dist));
const fixture = (c) => JSON.parse(readFileSync(new URL(`fixtures/times_${c}.json`, import.meta.url), 'utf8'));

for (const city of ['makkah', 'cairo', 'london']) {
  test(`prayer times match GET /api/v1/times for ${city}`, () => {
    const api = fixture(city);
    const t = timesFor({ cityId: city }, new Date(`${api.date}T12:00:00Z`), 0);
    for (const p of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) assert.equal(clock(t[p], api.timezone), api.times[p], p);
  });
}

test('voluntary fasts: Monday, Thursday, the white days, and never in Ramadan, on Eid al-Fitr or 10–13 Dhul Hijja', () => {
  let white = 0;
  for (let d = new Date(2026, 0, 1, 12); d.getFullYear() === 2026; d.setDate(d.getDate() + 1)) {
    const h = hijri(d); const r = fastReason(d);
    const banned = h.month === 9 || (h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13);
    if (banned) { assert.equal(r, null, d.toDateString()); continue; }
    if (h.day >= 13 && h.day <= 15) { assert.equal(r, 'white', d.toDateString()); white++; continue; }
    assert.equal(r, d.getDay() === 1 ? 'mon' : d.getDay() === 4 ? 'thu' : null, d.toDateString());
  }
  assert.ok(white >= 30 && white <= 36, `white days in 2026: ${white}`);
  // Fixed examples (Umm al-Qura): a Monday in Ramadan 1447 and the day of Eid al-Fitr.
  assert.equal(fastReason(new Date(2026, 1, 23, 12)), null);
  assert.equal(hijri(new Date(2026, 1, 23, 12)).month, 9);
  assert.equal(fastReason(new Date(2026, 2, 20, 12)), null);
});

test('the tray: the next prayer, then Fajr of tomorrow after Isha', () => {
  const s = { cityId: 'makkah', asr: 'shafi' };
  const noon = Date.parse('2026-11-29T09:00:00Z'); // 12:00 in Makkah, dhuhr at 12:09
  assert.equal(nextPrayer(s, noon).p, 'dhuhr');
  const late = Date.parse('2026-11-29T20:00:00Z'); // 23:00 in Makkah
  const n = nextPrayer(s, late); assert.equal(n.p, 'fajr'); assert.ok(n.at > late && n.at - late < 8 * 3600000);
  assert.ok(!PRAYERS.includes('sunrise'));
  const ar = nextLine(s, 'ar', (x) => `بعد ${x}`, noon, 'Asia/Riyadh').line;
  assert.match(ar, /^الصلاة القادمة: الظهر /); assert.match(ar, /بعد ٩ د\)$/);
  assert.match(nextLine(s, 'en', (x) => `in ${x}`, noon, 'Asia/Riyadh').line, /^Next prayer: Dhuhr 12:09 \(in 9 m\)$/);
  assert.equal(left(65 * 60000, 'en'), '1:05');
  assert.equal(left(0, 'ar'), '٠ د');
});

const { mediaPlan, messageFor } = await import(new URL('media-logic.js', dist));
test('media keys: a recitation can pause, seek 15 s and change surah; the radio only plays, pauses and stops', () => {
  const q = { queue: [{}, {}, {}], index: 0, track: { title: 'سورة الفاتحة', sub: 'مشاري العفاسي' }, playing: true, time: 10, duration: 60, rate: 1, live: null };
  const p = mediaPlan(q, 'نور لأمي');
  assert.equal(p.title, 'سورة الفاتحة'); assert.equal(p.artist, 'مشاري العفاسي');
  assert.deepEqual([...p.actions].sort(), ['nexttrack', 'pause', 'play', 'previoustrack', 'seekbackward', 'seekforward', 'stop']);
  assert.deepEqual({ ...p.position }, { duration: 60, position: 10, playbackRate: 1 });
  assert.ok(!mediaPlan({ ...q, index: 2 }, 'x').actions.includes('nexttrack'), 'no next after the last surah');
  const radio = mediaPlan({ ...q, live: 'noor', duration: 3000 }, 'x');
  assert.deepEqual([...radio.actions].sort(), ['pause', 'play', 'stop']);
  assert.equal(radio.position, null);
  assert.equal(mediaPlan({ queue: [], track: null }, 'x').active, false);
  assert.deepEqual({ ...messageFor('pause', true) }, { type: 'P_TOGGLE' });
  assert.equal(messageFor('pause', false), null);
  assert.equal(messageFor('play', true), null);
  assert.deepEqual({ ...messageFor('seekbackward', true) }, { type: 'P_SEEK', delta: -15 });
  assert.equal(messageFor('seekto', true), null);
});

test('the library: the site opens inside the app, other https pages in the browser, in the paths the site has', () => {
  assert.equal(linkTarget('https://noorliummi.io/quran/18'), 'library');
  assert.equal(linkTarget('https://www.noorliummi.io/'), 'library');
  assert.equal(linkTarget('https://noorliummi.io.example.com/'), 'browser');
  assert.equal(linkTarget('https://github.com/Abdeneoo/noorliummi'), 'browser');
  assert.equal(linkTarget('http://noorliummi.io/'), null);
  assert.equal(linkTarget('javascript:alert(1)'), null);
  assert.equal(sitePath('sections', 'ar'), '/sections');
  assert.equal(sitePath('sections', 'en'), '/en/tools');
  assert.equal(sitePath('sections', 'tr'), '/tr/sections');
  assert.equal(sitePath('search', 'ar'), '/search');
  assert.equal(sitePath('search', 'ur'), '/ur/search');
  assert.equal(sitePath('privacy', 'ar'), '/privacy');
  assert.equal(sitePath('privacy', 'id'), '/en/privacy');
  assert.equal(sitePath('sources', 'en'), '/en/sources');
});
