import { CITIES, NAMES, PRAYERS, timesFor, clock, hijri, placeOf, qibla, nearestMethod } from '../lib/engine.js';
import { ADHKAR } from '../lib/adhkar.js';
import { BASE, getSettings, saveSettings, getState, setState, safeAthar } from '../lib/config.js';
import { XL, PN } from '../lib/xlang.js';
import { t as dict, num, locale, applyDom, RTL } from '../lib/i18n.js';
import { initListen, bindListen } from './listen.js';
import { paintIcons, setIcon } from '../lib/icons.js';

const $ = (id) => document.getElementById(id);
const lg = () => (s.lang === 'en' || XL.includes(s.lang) ? s.lang : 'ar');
const T = () => dict(lg());
const pname = (p, l) => (XL.includes(l) ? PN[l][p] : NAMES[p][l === 'ar' ? 'ar' : 'en']);
const XLINK = { quran: '/quran', adhkar: '/adhkar', prayer: '/prayer', umrah: '/umrah', sections: '/sections', tafsir: '/tafsir', athar: '/athar' };
const link = (k, l) => (l === 'ar' || k === 'tafsir' || k === 'athar' ? XLINK[k] : l === 'en' && k === 'sections' ? '/en/tools' : `/${l}${XLINK[k]}`);
let s = {}; let st = {}; let showingSettings = false; let view = 'home'; let pool = []; let di = 0;
const today = () => new Date().toISOString().slice(0, 10);
const city = () => placeOf(s);

function renderPrayer() {
  const lang = lg(); const c = city(); const now = Date.now();
  $('cityBadge').textContent = lang === 'ar' ? c.ar : c.en; $('hijriDate').textContent = lang === 'ar' ? hijri().label : new Intl.DateTimeFormat(`${locale(lang)}-u-ca-islamic-umalqura`, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  renderRamadan(lang);
  const t = timesFor(s); let nk = PRAYERS.find((p) => t[p] > now); let nt = nk ? t[nk] : timesFor(s, new Date(), 1).fajr; nk = nk || 'fajr';
  $('nextPrayerName').textContent = pname(nk, lang);
  const sec = Math.max(0, Math.floor((nt - now) / 1000)); $('countdown').textContent = [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60].map((x) => String(x).padStart(2, '0')).join(':');
  const grid = $('prayerGrid'); grid.textContent = '';
  for (const p of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) { const d = document.createElement('div'); d.className = `prayer-pill${p === nk ? ' next' : ''}`; const a = document.createElement('span'); a.textContent = pname(p, lang); const b = document.createElement('strong'); b.textContent = clock(t[p], c.tz); d.append(a, b); grid.append(d); }
}
/** Ramadan line: day of Ramadan and time to Maghrib (iftar) / Fajr, or a countdown in the second half of Sha'ban (Umm al-Qura). */
function renderRamadan(lang) { const d = dict(lang);
  const el = $('ramadanLine'); if (!el) return; const h = hijri(); const now = Date.now(); const t = timesFor(s);
  const hm = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return num(lang, `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`); };
  let txt = '';
  if (h.month === 9) { const toM = t.maghrib - now; const toF = (t.fajr > now ? t.fajr : timesFor(s, new Date(), 1).fajr) - now;
    txt = d.ramDay(num(lang, h.day), toM > 0 ? d.iftarIn(hm(toM)) : d.fajrIn(hm(toF))); }
  else if (h.month === 8 && h.day >= 15) txt = d.ramIn(num(lang, 30 - h.day));
  el.hidden = !txt; el.textContent = txt;
}
function renderQibla() { const q = qibla(s); $('qiblaArrow').style.transform = `rotate(${q}deg)`; $('qiblaDeg').textContent = `${num(lg(), Math.round(q))}° ${T().fromNorth}`; }
function renderDhikr() { const x = pool[di % pool.length]; if (!x) return; $('dhikrText').textContent = x.t; $('dhikrRef').textContent = `${x.r} — حصن المسلم: ${x.title}`; $('dhikrText').lang = 'ar'; $('dhikrText').dir = 'rtl'; }
function renderCounters() {
  $('tasbeehCount').textContent = num(lg(), st.tasbeeh ?? 0);
  const tg = [33, 70, 100].includes(s.tasbeehTarget) ? s.tasbeehTarget : 33;
  $('tasbeehSub').textContent = `${T().of} ${num(lg(), tg)}`;
  document.querySelectorAll('#targetRow button').forEach((b) => b.classList.toggle('on', Number(b.dataset.tg) === tg));
  const done = st.wirdDate === today() ? st.wirdDone ?? 0 : 0; const goal = Math.max(1, s.wirdGoal);
  $('wirdProgressText').textContent = num(lg(), `${done}/${goal}`); $('wirdBar').style.width = `${Math.min(100, Math.round((done / goal) * 100))}%`;
}
function renderAthar() {
  const t = T(); const u = safeAthar(s.atharUrl);
  $('atharDesc').textContent = u ? (s.atharName ? `${t.atharFor} ${s.atharName}` : u) : t.atharEmpty;
  $('atharOpenLink').href = u || `${BASE}/athar`; $('atharOpenLink').textContent = u ? t.atharOpen : t.atharCreate;
}
function showView(v) {
  view = v; showingSettings = v !== 'home';
  if (v !== 'settings') v = 'home'; view = v; showingSettings = v === 'settings';
  for (const [id, k] of [['homeView', 'home'], ['settingsView', 'settings']]) $(id).classList.toggle('hidden', k !== v);
  applyLang(); if (v === 'settings') loadAdhans();
}
function applyLang() {
  const lang = lg(); const t = T(); applyDom(lang);
  document.documentElement.lang = lang; document.documentElement.dir = RTL(lang) ? 'rtl' : 'ltr'; document.body.dataset.theme = s.theme || 'light';
  setIcon($('themeBtn'), s.theme === 'light' ? 'moon' : 'sun'); setIcon($('tabToggleBtn'), showingSettings ? 'close' : 'settings'); $('tabToggleBtn').title = showingSettings ? t.back : t.settings; $('muteBtn').title = t.muteHour; $('themeBtn').title = t.theme;
  $('nextPrayerLabel').textContent = t.next; $('nextDhikrBtn').textContent = t.swap; $('tasbeehResetBtn').textContent = t.reset;
  $('wirdPlusBtn').textContent = t.plusPage; $('openQuranLink').textContent = t.read; $('atharTitle').textContent = t.athar; $('tasbeehResetBtn').textContent = t.reset; $('editAtharBtn').textContent = t.edit;
  document.querySelectorAll('.footer-links a').forEach((a) => { const k = a.dataset.i18n === 'athar' ? 'athar_' : a.dataset.i18n; if (t[k]) a.textContent = t[k]; a.href = `${BASE}${link(a.dataset.i18n, lang)}`; });
  $('openQuranLink').href = `${BASE}/wird`; renderAthar();
}
async function loadAdhans() {
  try {
    const r = await fetch(`${BASE}/api/v1/adhans`); const j = await r.json(); const all = j.items || [];
    const fill = (sel, items, cur, first) => { sel.textContent = ''; if (first) sel.append(new Option(first, '')); for (const x of items) sel.append(new Option(lg() === 'ar' ? x.title : x.title_en, x.url)); sel.value = cur || (first ? '' : items[0]?.url || ''); };
    fill($('adhanSelect'), all.filter((x) => x.kind === 'regular'), s.adhanUrl); fill($('adhanFajrSelect'), all.filter((x) => x.kind === 'fajr'), s.adhanFajrUrl, T().same);
    const lic = all.find((x) => x.url === s.adhanUrl) ?? all[0]; if (lic) $('adhanLicense').textContent = `${T().source} ${lic.by} — ${lic.license}`;
  } catch { $('adhanSelect').textContent = ''; $('adhanSelect').append(new Option('تعذّر تحميل القائمة (بلا إنترنت)', s.adhanUrl)); }
}
/** Ayah and hadith of the day: fetched once a day from the site and kept in chrome.storage.local (works offline afterwards). */
async function daily(kind) {
  const key = `daily:${kind}`; const d = (await chrome.storage.local.get(key))[key];
  if (d && d.date === today()) return d.j;
  try { const j = await (await fetch(`${BASE}/api/v1/${kind}?date=${today()}`)).json(); if (j && j.text) { await chrome.storage.local.set({ [key]: { date: today(), j } }); return j; } } catch { /* offline */ }
  return d?.j ?? null;
}
async function loadAyah() {
  const a = await daily('ayah-of-day'); if (a) { $('ayahText').textContent = a.text; $('ayahRef').textContent = `${a.surah_name} — ${a.ayah}`; $('ayahLink').href = a.url; $('ayahCard').hidden = false; }
  const h = await daily('hadith-of-day'); if (h) { $('hadithText').textContent = h.text; $('hadithRef').textContent = `${h.book} — ${h.number}`; $('hadithLink').href = h.url; $('hadithCard').hidden = false; }
}
function renderMute() {
  const on = s.muteUntil && Date.now() < s.muteUntil; $('muteBtn').classList.toggle('active', Boolean(on)); setIcon($('muteBtn'), on ? 'bellOff' : 'bell');
  $('muteState').textContent = on ? `${T().until} ${new Date(s.muteUntil).toLocaleTimeString(locale(lg()), { hour: '2-digit', minute: '2-digit' })}` : '';
}
async function renderFocus() { const a = await chrome.alarms.get('focus'); $('focusState').textContent = a ? `${T().ends} ${new Date(a.scheduledTime).toLocaleTimeString(locale(lg()), { hour: '2-digit', minute: '2-digit' })}` : ''; }
function fillSettings() {
  $('citySelect').textContent = ''; if (s.custom) $('citySelect').append(new Option(T().myLocation, 'here')); for (const c of CITIES) $('citySelect').append(new Option(lg() === 'ar' ? c.ar : c.en, c.id)); $('citySelect').value = s.cityId;
  $('cityQuick').textContent = ''; if (s.custom) $('cityQuick').append(new Option(`${T().myLocation}${s.custom.ar !== 'موقعي الحالي' ? ` (${lg() === 'ar' ? s.custom.ar : s.custom.en})` : ''}`, 'here')); for (const c of CITIES) $('cityQuick').append(new Option(lg() === 'ar' ? c.ar : c.en, c.id)); $('cityQuick').value = s.cityId;
  $('asrSelect').value = s.asr; $('duhaToggle').checked = s.duhaEnabled; $('duhaMinInput').value = s.duhaAfterSunrise; $('qiyamToggle').checked = s.qiyamEnabled; $('qiyamSleepToggle').checked = s.qiyamIgnoresSleep;
  $('adhanToggle').checked = s.adhanEnabled; $('prePrayerToggle').checked = s.prePrayerEnabled; $('preMinutesInput').value = s.prePrayerMinutes;
  $('dhikrIntervalSelect').value = String(s.dhikrIntervalMinutes); $('fastingToggle').checked = s.fastingReminderEnabled; $('fastAtInput').value = s.fastReminderAt; $('kahfToggle').checked = s.kahfReminderEnabled;
  $('sleepToggle').checked = s.sleepModeEnabled; $('sleepStartInput').value = s.sleepStart; $('sleepEndInput').value = s.sleepEnd;
  $('wirdGoalInput').value = s.wirdGoal; $('wirdHoursInput').value = s.wirdReminderHours; $('langSelect').value = s.lang;
  $('badgeToggle').checked = s.badgeEnabled !== false; renderMute(); renderFocus();
  const box = $('prayersOn'); box.textContent = ''; for (const p of PRAYERS) { const l = document.createElement('label'); l.className = 'field row'; const sp = document.createElement('span'); sp.textContent = pname(p, lg()); const i = document.createElement('input'); i.type = 'checkbox'; i.checked = s.prayersOn[p]; i.addEventListener('change', async () => { s.prayersOn = { ...s.prayersOn, [p]: i.checked }; await saveSettings(s); }); l.append(sp, i); box.append(l); }
}
/** Uses the device's own location (rounded to about 1 km, kept on this device only; never sent anywhere). */
function locate(msg, done) {
  msg.textContent = '…';
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const lat = Math.round(pos.coords.latitude * 100) / 100; const lng = Math.round(pos.coords.longitude * 100) / 100;
    const near = CITIES.map((c) => ({ c, d: Math.hypot(c.lat - lat, (c.lng - lng) * Math.cos(lat * Math.PI / 180)) })).sort((a, b) => a.d - b.d)[0];
    // The exact spot is kept; within about 30 km of a listed city it carries that city's name instead of «موقعي الحالي».
    const named = near && near.d < 0.27;
    s.custom = { id: 'here', ar: named ? near.c.ar : 'موقعي الحالي', en: named ? near.c.en : 'My location', lat, lng, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, method: named ? near.c.method : nearestMethod(lat, lng) }; s.cityId = 'here';
    await saveSettings(s); fillSettings(); applyLang(); renderPrayer(); renderQibla(); msg.textContent = T().locSaved; done?.();
  }, () => { msg.textContent = T().locDenied; }, { timeout: 15000, maximumAge: 3600000 });
}
function bind() {
  $('tabToggleBtn').addEventListener('click', () => showView(showingSettings ? 'home' : 'settings'));
  $('prayerStrip').addEventListener('click', (e) => {
    if (e.target.closest('#cityChip')) { const r = $('cityRow'); r.hidden = !r.hidden; if (!r.hidden) $('cityQuick').focus(); return; }
    const g = $('prayerGrid'); g.hidden = !g.hidden; $('prayerStrip').setAttribute('aria-expanded', String(!g.hidden));
  });
  $('cityQuick').addEventListener('change', async (e) => { s.cityId = e.target.value; await saveSettings(s); fillSettings(); applyLang(); renderPrayer(); renderQibla(); $('cityRow').hidden = true; });
  $('locateQuick').addEventListener('click', () => locate($('locateQuickMsg'), () => { $('cityRow').hidden = true; }));
  document.addEventListener('noor:view', (e) => showView(e.detail));
  bindListen(lg);
  $('themeBtn').addEventListener('click', async () => { s.theme = s.theme === 'light' ? 'dark' : 'light'; applyLang(); await saveSettings(s); });
  $('muteBtn').addEventListener('click', async () => { const on = s.muteUntil && Date.now() < s.muteUntil; s.muteUntil = on ? 0 : Date.now() + 3600000; renderMute(); await saveSettings(s); });
  document.querySelectorAll('[data-mute]').forEach((b) => b.addEventListener('click', async () => { const m = Number(b.dataset.mute); s.muteUntil = m ? Date.now() + m * 60000 : 0; renderMute(); await saveSettings(s); }));
  document.querySelectorAll('#targetRow button').forEach((b) => b.addEventListener('click', async () => { s.tasbeehTarget = Number(b.dataset.tg); st.tasbeeh = 0; renderCounters(); await setState({ tasbeeh: 0 }); await saveSettings(s); }));
  document.querySelectorAll('[data-focus]').forEach((b) => b.addEventListener('click', () => chrome.runtime.sendMessage({ type: 'FOCUS', minutes: Number(b.dataset.focus) }, () => renderFocus())));
  $('nextDhikrBtn').addEventListener('click', () => { di++; renderDhikr(); });
  $('tasbeehBtn').addEventListener('click', async () => { const tg = [33, 70, 100].includes(s.tasbeehTarget) ? s.tasbeehTarget : 33; st.tasbeeh = ((st.tasbeeh ?? 0) + 1) % (tg + 1); renderCounters(); await setState({ tasbeeh: st.tasbeeh }); });
  $('tasbeehResetBtn').addEventListener('click', async () => { st.tasbeeh = 0; renderCounters(); await setState({ tasbeeh: 0 }); });
  $('wirdPlusBtn').addEventListener('click', async () => { const d = st.wirdDate === today() ? st.wirdDone ?? 0 : 0; st.wirdDate = today(); st.wirdDone = d + 1; renderCounters(); await setState({ wirdDate: st.wirdDate, wirdDone: st.wirdDone }); });
  $('editAtharBtn').addEventListener('click', () => { $('atharNameInput').value = s.atharName; $('atharUrlInput').value = s.atharUrl; $('atharForm').classList.toggle('hidden'); });
  $('atharForm').addEventListener('submit', async (e) => { e.preventDefault(); const u = safeAthar($('atharUrlInput').value.trim()); s.atharName = $('atharNameInput').value.trim().slice(0, 60); s.atharUrl = u; $('atharForm').classList.add('hidden'); renderAthar(); await saveSettings(s); });
  const bindS = (id, key, prop = 'value', tf = (v) => v) => $(id).addEventListener('change', async (e) => { s[key] = tf(e.target[prop]); await saveSettings(s); applyLang(); renderPrayer(); renderCounters(); renderQibla(); renderMute(); if (key === 'lang') { fillSettings(); loadAdhans(); initListen(lg()); } });
  $('citySelect').addEventListener('change', async (e) => { s.cityId = e.target.value; await saveSettings(s); applyLang(); renderPrayer(); renderQibla(); }); bindS('adhanToggle', 'adhanEnabled', 'checked'); bindS('prePrayerToggle', 'prePrayerEnabled', 'checked');
  bindS('preMinutesInput', 'prePrayerMinutes', 'value', (v) => Math.min(60, Math.max(1, Number(v) || 10))); bindS('dhikrIntervalSelect', 'dhikrIntervalMinutes', 'value', Number);
  bindS('fastingToggle', 'fastingReminderEnabled', 'checked'); bindS('fastAtInput', 'fastReminderAt'); bindS('kahfToggle', 'kahfReminderEnabled', 'checked');
  bindS('sleepToggle', 'sleepModeEnabled', 'checked'); bindS('sleepStartInput', 'sleepStart'); bindS('sleepEndInput', 'sleepEnd');
  bindS('wirdGoalInput', 'wirdGoal', 'value', (v) => Math.min(50, Math.max(1, Number(v) || 4))); bindS('wirdHoursInput', 'wirdReminderHours', 'value', (v) => Math.min(12, Math.max(0, Number(v) || 0)));
  bindS('langSelect', 'lang'); bindS('asrSelect', 'asr'); bindS('duhaToggle', 'duhaEnabled', 'checked'); bindS('duhaMinInput', 'duhaAfterSunrise', 'value', (v) => Math.min(60, Math.max(10, Number(v) || 20)));
  bindS('qiyamToggle', 'qiyamEnabled', 'checked'); bindS('qiyamSleepToggle', 'qiyamIgnoresSleep', 'checked'); bindS('badgeToggle', 'badgeEnabled', 'checked');
  $('locateBtn').addEventListener('click', () => locate($('locateMsg')));
  bindS('adhanSelect', 'adhanUrl'); bindS('adhanFajrSelect', 'adhanFajrUrl');
  $('testAdhanBtn').addEventListener('click', () => chrome.runtime.sendMessage({ type: 'TEST_ADHAN' }));
  $('stopAdhanBtn').addEventListener('click', () => chrome.runtime.sendMessage({ type: 'STOP_ADHAN' }));
}
(async function init() {
  paintIcons();
  s = await getSettings(); st = await getState();
  pool = ADHKAR.filter((x) => s.dhikrChapters.includes(x.ch)); di = Math.floor(Math.random() * Math.max(1, pool.length));
  fillSettings(); applyLang(); renderPrayer(); renderQibla(); renderDhikr(); renderCounters(); bind(); loadAyah();
  setInterval(renderPrayer, 1000);
  // While the adhan plays: a stop button at the top of the home screen.
  const bar = $('adhanStopBar'); const showBar = (v) => { bar.hidden = !(v && Date.now() - v < 10 * 60000); };
  chrome.storage.local.get('adhanPlaying').then((r) => showBar(r.adhanPlaying));
  chrome.storage.onChanged.addListener((c) => { if (c.adhanPlaying) showBar(c.adhanPlaying.newValue); });
  bar.addEventListener('click', () => { chrome.runtime.sendMessage({ type: 'STOP_ADHAN' }); bar.hidden = true; });
  initListen(lg()); // the player and the reciters live on the home screen
})();
