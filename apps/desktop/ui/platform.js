// نور لأمي — Windows: the small layer that gives the extension's code (apps/extension, copied unchanged by
// scripts/sync-ui.mjs) the browser APIs it expects, on top of Tauri. Loaded first, as a classic script.
//   chrome.storage.local  → a JSON file in the app's data folder (Rust commands kv_load / kv_save), on this device only
//   chrome.alarms         → an in-app scheduler. The native clock (lib.rs) wakes this page at the nearest alarm and
//                           every 30 s, since a hidden window's own timers can be slowed; after Windows sleeps, the
//                           alarms that came due fire on waking (the extension skips an adhan more than 10 min late)
//                           and the day is rescheduled
//   chrome.notifications  → Windows notifications (toast.rs). The adhan's gets «⏹ إيقاف الأذان» and stays on screen
//                           (on Chrome the extension adds it; with no offscreen API it leaves it to us), and is
//                           removed when the adhan ends
//   chrome.runtime        → messages between the two halves of the extension, now in the same window
//   chrome.tabs.create    → noorliummi.io in the library window, anything else in the default browser (library.rs)
//   chrome.action badge   → the tray icon's tooltip
// chrome.offscreen is left out on purpose: the extension then plays audio in its own page, as on Firefox, and this
// window stays alive (hidden in the tray) after it is closed.
(() => {
  'use strict';
  const T = window.__TAURI__;
  if (!T) { console.error('platform.js: not running inside the Noor Li Ummi desktop app'); return; }
  const invoke = T.core.invoke;
  const clone = (v) => (v === undefined ? undefined : structuredClone(v));
  const event = () => { const ls = []; return { ls, addListener: (f) => ls.push(f), removeListener: (f) => { const i = ls.indexOf(f); if (i >= 0) ls.splice(i, 1); }, hasListener: (f) => ls.includes(f) }; };
  const fire = (ev, ...args) => { for (const f of [...ev.ls]) { try { f(...args); } catch (e) { console.error(e); } } };
  const done = (cb, v) => { if (typeof cb === 'function') cb(v); return v; };

  // ---- storage ----
  let data = {};
  const ready = invoke('kv_load').then((j) => { data = j && typeof j === 'object' ? j : {}; }).catch((e) => console.error('kv_load', e));
  let saveTimer = 0;
  const persist = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => invoke('kv_save', { data }).catch((e) => console.error('kv_save', e)), 150); };
  const onChanged = event();
  const pick = (keys) => {
    if (keys == null) return clone(data);
    if (typeof keys === 'string') keys = [keys];
    const out = {};
    if (Array.isArray(keys)) { for (const k of keys) if (k in data) out[k] = clone(data[k]); }
    else for (const [k, d] of Object.entries(keys)) out[k] = k in data ? clone(data[k]) : d;
    return out;
  };
  const change = (mut) => {
    const ch = mut();
    if (Object.keys(ch).length) { persist(); fire(onChanged, ch, 'local'); }
  };
  const local = {
    get: async (keys, cb) => { await ready; return done(cb, pick(keys)); },
    set: async (items, cb) => { await ready; change(() => { const ch = {}; for (const [k, v] of Object.entries(items || {})) { ch[k] = { oldValue: data[k], newValue: clone(v) }; data[k] = clone(v); } return ch; }); return done(cb); },
    remove: async (keys, cb) => { await ready; change(() => { const ch = {}; for (const k of [].concat(keys)) if (k in data) { ch[k] = { oldValue: data[k] }; delete data[k]; } return ch; }); return done(cb); },
    clear: async (cb) => { await ready; change(() => { const ch = {}; for (const k of Object.keys(data)) ch[k] = { oldValue: data[k] }; data = {}; return ch; }); return done(cb); },
  };

  // ---- runtime messages (both halves live in this window) ----
  const onMessage = event();
  const sendMessage = (msg, cb) => new Promise((resolve) => {
    setTimeout(() => {
      let settled = false; let waiting = false;
      const reply = (v) => { if (!settled) { settled = true; resolve(v); done(cb, v); } };
      for (const f of [...onMessage.ls]) {
        try {
          const r = f(clone(msg), { id: 'desktop' }, reply);
          if (r === true) waiting = true; else if (r && typeof r.then === 'function') { waiting = true; r.then(reply, () => reply(undefined)); }
        } catch (e) { console.error(e); }
      }
      if (!waiting) reply(undefined);
    }, 0);
  });
  const onStartup = event(); const onInstalled = event();
  const runtime = {
    id: 'desktop',
    lastError: undefined,
    getURL: (p) => new URL(`/${String(p).replace(/^\//, '')}`, location.origin).href,
    sendMessage, onMessage, onStartup, onInstalled,
  };

  // ---- alarms ----
  const alarms = new Map(); const onAlarm = event(); let nextTimer = 0;
  const due = () => {
    const now = Date.now();
    for (const a of [...alarms.values()]) {
      if (a.scheduledTime > now) continue;
      const fired = { name: a.name, scheduledTime: a.scheduledTime, periodInMinutes: a.periodInMinutes };
      if (a.periodInMinutes) { while (a.scheduledTime <= now) a.scheduledTime += a.periodInMinutes * 60000; } else alarms.delete(a.name);
      fire(onAlarm, fired);
    }
    arm();
  };
  const arm = () => {
    clearTimeout(nextTimer);
    let soon = Infinity; for (const a of alarms.values()) soon = Math.min(soon, a.scheduledTime);
    if (soon < Infinity) nextTimer = setTimeout(due, Math.max(0, Math.min(soon - Date.now(), 2 ** 31 - 1)));
    invoke('wake_at', { at: soon < Infinity ? soon : 0 }).catch(() => {});
  };
  setInterval(due, 30000);
  document.addEventListener('visibilitychange', due);
  T.event.listen('noor://tick', () => due());
  // Woke from sleep, or the time zone changed: fire what came due (late adhans are skipped by the extension),
  // then rebuild the day's alarms as at start-up (schedule + badge).
  let tz = new Date().getTimezoneOffset();
  const replan = () => { due(); setTimeout(() => fire(onStartup), 2000); };
  T.event.listen('noor://resume', replan);
  T.event.listen('noor://tick', () => { const z = new Date().getTimezoneOffset(); if (z !== tz) { tz = z; replan(); } });
  const chromeAlarms = {
    create: (name, info) => {
      if (typeof name === 'object') { info = name; name = ''; }
      const when = info.when ?? Date.now() + (info.delayInMinutes ?? info.periodInMinutes ?? 0) * 60000;
      alarms.set(name, { name, scheduledTime: when, periodInMinutes: info.periodInMinutes });
      arm();
    },
    get: async (name, cb) => done(cb, alarms.has(name) ? { ...alarms.get(name) } : undefined),
    getAll: async (cb) => done(cb, [...alarms.values()].map((a) => ({ ...a }))),
    clear: async (name, cb) => { const had = alarms.delete(name); arm(); return done(cb, had); },
    clearAll: async (cb) => { alarms.clear(); arm(); return done(cb, true); },
    onAlarm,
  };

  // ---- notifications ----
  // The words the extension's own adhan button uses (background/service-worker.js).
  const STOP = { ar: '⏹ إيقاف الأذان', en: '⏹ Stop the adhan', tr: '⏹ Ezanı durdur', id: '⏹ Hentikan azan', ur: '⏹ اذان بند کریں' };
  let nid = 0; const shown = new Set();
  const onClosed = event(), onClicked = event(), onButtonClicked = event();
  const notifications = {
    create: (id, opts, cb) => {
      if (typeof id === 'object') { cb = opts; opts = id; id = `n${++nid}`; }
      const s = data.settings || {};
      // A ringing adhan: the stop button, on screen until the user acts. A muted one is a quiet notice.
      const adhan = id.startsWith('adhan-') && !opts.silent && s.adhanEnabled !== false;
      const buttons = adhan ? [STOP[s.lang] || STOP.ar] : (opts.buttons || []).map((x) => x.title);
      shown.add(id);
      invoke('toast_show', { id, title: opts.title || '', body: opts.message || '', button: buttons[0] || null, sticky: adhan || !!opts.requireInteraction, silent: adhan || !!opts.silent })
        .catch((e) => console.error('toast', e));
      done(cb, id); return Promise.resolve(id);
    },
    clear: async (id, cb) => { const had = shown.delete(id); invoke('toast_clear', { id }).catch(() => {}); return done(cb, had); },
    getAll: async (cb) => done(cb, Object.fromEntries([...shown].map((k) => [k, true]))),
    onClosed, onClicked, onButtonClicked,
  };
  T.event.listen('noor://toast', ({ payload: { id, kind } }) => {
    shown.delete(id);
    if (kind === 'button') fire(onButtonClicked, id, 0);
    else if (kind === 'click') fire(onClicked, id);
    else fire(onClosed, id, true);
  });
  // The adhan ended or was stopped (from the window, the tray or the notification): take its notification away.
  onChanged.addListener((ch) => {
    if (ch.adhanPlaying && !ch.adhanPlaying.newValue) for (const k of [...shown]) if (k.startsWith('adhan-')) notifications.clear(k);
  });

  // noorliummi.io opens in the app's library window, any other https page in the default browser (library.rs checks again).
  const openLink = (url) => (/^https:\/\//.test(url || '') ? invoke('open_library', { url }).catch((e) => console.error('open_library', e)) : Promise.resolve());
  const tabs = { create: async ({ url }) => openLink(url) };
  document.addEventListener('click', (e) => {
    const a = e.target?.closest?.('a[href]'); if (!a || e.defaultPrevented || !/^https:\/\//.test(a.href)) return;
    e.preventDefault(); openLink(a.href);
  }, true);
  // The toolbar badge has no place on the desktop: the tray tooltip and menu show the next prayer instead (desktop.js).
  const action = {
    setBadgeText: () => window.dispatchEvent(new Event('noor-minute')),
    setBadgeBackgroundColor: () => {}, setBadgeTextColor: () => {},
  };
  // The extension's right-click «search in Noor Li Ummi» has no place on the desktop; a global shortcut replaces it (phase 5).
  const contextMenus = { create: () => {}, removeAll: (cb) => done(cb), onClicked: event() };

  window.chrome = { storage: { local, onChanged }, runtime, alarms: chromeAlarms, notifications, tabs, action, contextMenus };
  window.browser = undefined;

  // First run → onInstalled (writes the default settings, from the Windows language); later runs → onStartup.
  // The window's interface has already read the settings by then (none yet: Arabic by default), so on the first run the
  // page is reloaded once the settings exist, to open in the language Windows uses.
  document.addEventListener('DOMContentLoaded', async () => {
    await ready;
    if (data['desktop.installed']) { fire(onStartup); return; }
    await local.set({ 'desktop.installed': Date.now() }); fire(onInstalled, { reason: 'install' });
    for (let i = 0; i < 40 && !data.settings; i++) await new Promise((r) => setTimeout(r, 50));
    if (data.settings && data.settings.lang !== 'ar') { clearTimeout(saveTimer); await invoke('kv_save', { data }).catch(() => {}); location.reload(); }
  });
})();
