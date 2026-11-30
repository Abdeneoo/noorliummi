// Unit tests for ui/platform.js (the browser APIs the extension expects, on Tauri), run with fake Tauri and fake time:
// alarms that came due while Windows slept, the native wake-up, rescheduling after sleep or a time-zone change,
// and the adhan notification's stop button. `node --test test/`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../ui/platform.js', import.meta.url), 'utf8');

function load(stored = {}) {
  let now = Date.UTC(2026, 10, 29, 9, 0, 0);
  const timers = []; let tid = 0;
  const calls = []; const listeners = {}; const docEvents = {};
  const ctx = {
    console, structuredClone, URL, Promise, Object, Array, Map, Set, Math, JSON, Number, String, Error,
    location: { origin: 'http://tauri.localhost' },
    setTimeout: (f, ms = 0) => { timers.push({ id: ++tid, at: now + ms, f }); return tid; },
    clearTimeout: (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
    setInterval: () => 0,
    document: { addEventListener: (e, f) => { (docEvents[e] ||= []).push(f); } },
    dispatchEvent: () => {}, window: {},
    Event: class { constructor(t) { this.type = t; } },
  };
  ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
  ctx.window.__TAURI__ = {
    core: { invoke: async (cmd, args) => { calls.push([cmd, args]); if (cmd === 'kv_load') return structuredClone(stored); return undefined; } },
    event: { listen: (name, f) => { (listeners[name] ||= []).push(f); return Promise.resolve(() => {}); } },
  };
  ctx.window.window = ctx.window;
  vm.createContext(ctx);
  // platform.js reads `window.__TAURI__` and writes `window.chrome`: make window the global object's view.
  vm.runInContext(`var window = this; window.__TAURI__ = __T;`, Object.assign(ctx, { __T: ctx.window.__TAURI__ }));
  vm.runInContext(SRC, ctx);
  const run = async (ms) => { // advance the fake clock, running timers that come due
    const end = now + ms;
    for (;;) { timers.sort((a, b) => a.at - b.at); const t = timers[0]; if (!t || t.at > end) break; timers.shift(); now = Math.max(now, t.at); t.f(); await Promise.resolve(); }
    now = end;
  };
  const emit = async (name, payload) => { for (const f of listeners[name] || []) f({ payload }); await new Promise((r) => setImmediate(r)); };
  const sleep = (ms) => { now += ms; }; // Windows asleep: no timer runs
  return { chrome: ctx.chrome, calls, emit, run, sleep, now: () => now, start: async () => { for (const f of docEvents.DOMContentLoaded || []) await f(); } };
}

test('an alarm fires on time, and the native clock is told when to wake the page', async () => {
  const p = load(); const fired = [];
  p.chrome.alarms.onAlarm.addListener((a) => fired.push(a));
  const at = p.now() + 5 * 60000;
  p.chrome.alarms.create('adhan:dhuhr:1', { when: at });
  assert.equal(p.calls.filter((c) => c[0] === 'wake_at').at(-1)[1].at, at);
  await p.run(5 * 60000);
  assert.equal(fired.length, 1); assert.equal(fired[0].scheduledTime, at);
});

test('after sleep, a due alarm fires on waking with its original time, so the extension can skip a late adhan', async () => {
  const p = load(); const fired = [];
  p.chrome.alarms.onAlarm.addListener((a) => fired.push(a));
  const at = p.now() + 60000;
  p.chrome.alarms.create('adhan:asr:1', { when: at });
  p.sleep(45 * 60000); // the timer never ran
  await p.emit('noor://resume', 45 * 60000);
  assert.equal(fired.length, 1);
  assert.equal(fired[0].scheduledTime, at);
  assert.ok(p.now() - fired[0].scheduledTime > 10 * 60000, 'late by more than 10 minutes: the extension does not ring');
});

test('waking from sleep, or a time-zone change, reschedules the day (onStartup)', async () => {
  const p = load({ 'desktop.installed': 1 }); let startups = 0;
  p.chrome.runtime.onStartup.addListener(() => startups++);
  await p.start(); assert.equal(startups, 1);
  await p.emit('noor://resume', 3600000); await p.run(2500);
  assert.equal(startups, 2);
});

test('a periodic alarm moves past the missed periods instead of firing once per period', async () => {
  const p = load(); const fired = [];
  p.chrome.alarms.onAlarm.addListener((a) => fired.push(a.name));
  p.chrome.alarms.create('badge', { periodInMinutes: 1 });
  p.sleep(30 * 60000);
  await p.emit('noor://tick', p.now());
  assert.deepEqual(fired, ['badge']);
  const a = await p.chrome.alarms.get('badge');
  assert.ok(a.scheduledTime > p.now() && a.scheduledTime <= p.now() + 60000);
});

test('the adhan notification gets «⏹ إيقاف الأذان», stays on screen, and is silent (the app plays the adhan)', async () => {
  const p = load({ settings: { lang: 'ar', adhanEnabled: true } });
  await p.chrome.storage.local.get('settings');
  p.chrome.notifications.create('adhan-dhuhr-1', { title: 'حان وقت صلاة الظهر', message: 'دخل وقت الظهر', priority: 2, silent: false });
  const [, args] = p.calls.find((c) => c[0] === 'toast_show');
  assert.equal(args.button, '⏹ إيقاف الأذان');
  assert.equal(args.sticky, true); assert.equal(args.silent, true);
});

test('a muted adhan is a quiet notice with no button; other notifications keep their own sound', async () => {
  const p = load({ settings: { lang: 'en' } });
  await p.chrome.storage.local.get('settings');
  p.chrome.notifications.create('adhan-asr-1', { title: 'Time for Asr', message: 'Adhan muted for your meeting.', silent: true });
  p.chrome.notifications.create('dhikr-1', { title: 'Remembrance', message: '…', silent: false });
  const shows = p.calls.filter((c) => c[0] === 'toast_show').map((c) => c[1]);
  assert.equal(shows[0].button, null); assert.equal(shows[0].sticky, false); assert.equal(shows[0].silent, true);
  assert.equal(shows[1].button, null); assert.equal(shows[1].silent, false);
});

test('the stop button, a click or closing the notification reach the extension; the notification goes when the adhan ends', async () => {
  const p = load({ settings: { lang: 'ar' } });
  await p.chrome.storage.local.get('settings');
  const got = [];
  p.chrome.notifications.onButtonClicked.addListener((id, i) => got.push(['button', id, i]));
  p.chrome.notifications.onClicked.addListener((id) => got.push(['click', id]));
  p.chrome.notifications.onClosed.addListener((id, byUser) => got.push(['closed', id, byUser]));
  await p.emit('noor://toast', { id: 'adhan-a', kind: 'button' });
  await p.emit('noor://toast', { id: 'adhan-b', kind: 'click' });
  await p.emit('noor://toast', { id: 'adhan-c', kind: 'closed' });
  assert.deepEqual(JSON.parse(JSON.stringify(got)), [['button', 'adhan-a', 0], ['click', 'adhan-b'], ['closed', 'adhan-c', true]]);

  p.chrome.notifications.create('adhan-isha-1', { title: 'x', message: 'y' });
  await p.chrome.storage.local.set({ adhanPlaying: Date.now() });
  assert.ok(!p.calls.some((c) => c[0] === 'toast_clear'));
  await p.chrome.storage.local.set({ adhanPlaying: 0 });
  assert.deepEqual(p.calls.filter((c) => c[0] === 'toast_clear').map((c) => c[1].id), ['adhan-isha-1']);
});
