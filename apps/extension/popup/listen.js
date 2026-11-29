// Listen view: choose a recitation (IslamHouse mushafs, by surah) or an audio lesson, and control the background player.
import { BASE } from '../lib/config.js';
import { SURAHS } from '../lib/surahs.js';
import { t as dict, num } from '../lib/i18n.js';
import { svg, setIcon } from '../lib/icons.js';
const $ = (id) => document.getElementById(id);
let L = 'ar'; let state = null; let lessonPage = 1; let lessonCat = 0; let seeking = false;
const T = () => dict(L);
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return num(L, `${h ? `${h}:` : ''}${h ? String(m).padStart(2, '0') : m}:${String(x).padStart(2, '0')}`); };
async function cached(key, url, hours) {
  const c = (await chrome.storage.local.get(key))[key]; if (c && Date.now() - c.at < hours * 3600000) return c.j;
  const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); const j = await r.json(); await chrome.storage.local.set({ [key]: { at: Date.now(), j } }); return j;
}
/** Sends a player command, making sure the player (offscreen document / Firefox background) exists first. */
async function cmd(msg) {
  try { await chrome.runtime.sendMessage({ type: 'P_ENSURE' }); const s = await chrome.runtime.sendMessage(msg); if (s) render(s); return s; } catch { return null; }
}
function render(s) {
  state = s; const tr = s?.track; const d = T();
  $('plTitle').textContent = tr ? tr.title : d.nothing; $('plSub').textContent = tr ? tr.sub || '' : '';
  setIcon($('plKind'), tr ? (s.live ? 'radio' : tr.kind === 'quran' ? 'book' : 'cap') : 'headphones', 20);
  document.querySelectorAll('#radioList li').forEach((li) => li.classList.toggle('on-air', li.dataset.slug === s?.live));
  setIcon($('plToggle'), s?.playing ? 'pause' : 'play', 22, true); $('plLoading').hidden = !s?.loading;
  if (!seeking) $('plSeek').value = s?.duration ? Math.round((s.time / s.duration) * 1000) : 0;
  $('plCur').textContent = fmt(s?.time); $('plDur').textContent = fmt(s?.duration);
  $('plRate').value = String(s?.rate || 1);
  ['plPrev', 'plBack', 'plToggle', 'plFwd', 'plNext', 'plStop', 'plSeek'].forEach((id) => { $(id).disabled = !tr; });
  document.querySelectorAll('#surahList li').forEach((li) => li.classList.toggle('on-air', Boolean(tr) && li.dataset.url === tr.url));
  $('playerCard').classList.toggle('idle', !tr); $('playerCard').classList.toggle('live', Boolean(s?.live));
}
// ---- إذاعة نور لأمي ----
let stations = [];
async function loadRadio() {
  const ul = $('radioList'); const d = T();
  try { const j = await (await fetch(`${BASE}/api/radio`, { cache: 'no-store' })).json(); stations = (j.stations || []).filter((s) => s.kind === 'virtual' && s.status === 'active' && s.live); } catch { stations = []; }
  ul.textContent = '';
  if (!stations.length) { const li = document.createElement('li'); li.className = 'muted small'; li.textContent = d.offline || '—'; ul.append(li); return; }
  for (const s of stations) {
    const li = document.createElement('li'); li.dataset.slug = s.slug; const b = document.createElement('button'); b.type = 'button'; b.className = 'row';
    const t = document.createElement('strong'); t.textContent = L === 'ar' || !s.title_en ? s.title_ar : s.title_en;
    const n = document.createElement('span'); n.className = 'now'; n.textContent = s.now ? `${d.onAir}: ${s.programme ? `${s.programme} — ` : ''}${s.now.title}` : '';
    const av = document.createElement('span'); av.className = 'avatar ic-av'; av.innerHTML = svg('radio', 16); const meta = document.createElement('span'); meta.className = 'row-meta'; meta.append(t, n); b.append(av, meta); b.onclick = () => { fetch(`${BASE}/api/radio/${s.slug}?listen=1`).catch(() => {}); cmd({ type: 'P_RADIO', slug: s.slug, api: `${BASE}/api/radio` }); };
    li.append(b); ul.append(li);
  }
  if (state) render(state);
}
// ---- Quran: every reciter (MP3Quran + IslamHouse, continuous recitation only), then the surahs ----
let reciters = []; let shown = 40; let curRec = null; let curVer = null; let curFiles = []; let favs = [];
const pad3 = (n) => String(n).padStart(3, '0');
const sName = (n) => (L === 'ar' ? SURAHS[n - 1][0] : SURAHS[n - 1][1]);
const rName = (r) => (L === 'ar' || !r.en ? r.name : r.en);
const fold = (x) => (x || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652ـ]/g, '').toLowerCase();
function row(title, sub, onClick, extra) {
  const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button'; b.className = 'row';
  const m = document.createElement('span'); m.className = 'row-meta'; const t = document.createElement('strong'); t.textContent = title; m.append(t);
  if (sub) { const sm = document.createElement('small'); sm.className = 'muted'; sm.textContent = sub; m.append(sm); }
  b.append(m); if (extra) b.append(extra); b.onclick = onClick; li.append(b); return li;
}
function fillReciters() {
  const q = fold($('recSearch').value.trim()); const ul = $('recList'); ul.textContent = '';
  const list = q ? reciters.filter((r) => fold(r.name).includes(q) || fold(r.en).includes(q)) : reciters.slice(0, shown);
  for (const r of list) { const ar = document.createElement('span'); ar.className = 'row-go flip'; ar.innerHTML = svg('chevL', 16);
    const li = row(rName(r), r.versions.length > 1 ? `${num(L, r.versions.length)} ${T().versions}` : '', () => openReciter(r), ar);
    const av = document.createElement('span'); av.className = 'avatar'; av.textContent = (r.name.replace(/^(الشيخ|شيخ)\s+/, '').match(/[\p{L}]/u) || ['؟'])[0]; li.querySelector('.row').prepend(av); ul.append(li); }
  $('recMore').hidden = Boolean(q) || shown >= reciters.length; $('recMore').textContent = `${T().moreReciters} (${num(L, reciters.length)})`;
  $('recMsg').textContent = q && !list.length ? T().empty : '';
  const fav = $('recFav'); fav.textContent = '';
  for (const id of favs) { const r = reciters.find((x) => x.id === id); if (!r) continue; const c = document.createElement('button'); c.className = 'chip on'; c.innerHTML = `${svg('star', 13, true)}<span></span>`; c.lastChild.textContent = rName(r); c.onclick = () => openReciter(r); fav.append(c); }
}
async function loadReciters() {
  $('recMsg').textContent = T().loadingList;
  try {
    const j = await cached('noor.reciters1', `${BASE}/api/v1/quran-reciters`, 24); reciters = j.reciters || [];
    favs = (await chrome.storage.local.get('favReciters')).favReciters || []; $('recMsg').textContent = ''; fillReciters();
  } catch { $('recMsg').textContent = T().loadErr; }
}
async function filesFor(v) {
  if (v.src === 'mq') return (v.list || Array.from({ length: 114 }, (_, i) => i + 1)).map((n) => ({ n, url: `${v.server}${pad3(n)}.mp3` }));
  const a = await cached(`ih.album.${v.album}`, `${BASE}/api/v1/album?id=${v.album}`, 72);
  return (a.files || []).filter((f) => f.n >= 1 && f.n <= 114).sort((x, y) => x.n - y.n).map((f) => ({ n: f.n, url: f.url }));
}
async function fillSurahs() {
  const ul = $('surahList'); ul.textContent = ''; const q = fold($('surahSearch').value.trim());
  try { curFiles = await filesFor(curVer); } catch { curFiles = []; $('recMsg').textContent = T().loadErr; }
  for (const f of curFiles) {
    if (q && !fold(sName(f.n)).includes(q) && !fold(SURAHS[f.n - 1][0]).includes(q) && String(f.n) !== q) continue;
    const ic = document.createElement('span'); ic.className = 'row-go'; ic.innerHTML = svg('play', 14, true);
    const li = row(sName(f.n), '', () => playFrom(f.n), ic); const no = document.createElement('span'); no.className = 'sno'; no.textContent = num(L, f.n); li.querySelector('.row').prepend(no); li.dataset.url = f.url; ul.append(li);
  }
  if (state) render(state);
}
function setStar() { const on = favs.includes(curRec.id); setIcon($('recStar'), 'star', 18, on); $('recStar').classList.toggle('active', on); $('recStar').setAttribute('aria-pressed', String(on)); }
async function openReciter(r, verId) {
  curRec = r; curVer = r.versions.find((v) => v.id === verId) || r.versions[0];
  $('recBrowse').hidden = true; $('recPage').hidden = false; $('recName').textContent = rName(r); setStar();
  const sel = $('recVersion'); sel.textContent = ''; sel.hidden = r.versions.length < 2;
  for (const v of r.versions) sel.append(new Option(v.label, v.id)); sel.value = curVer.id;
  $('surahSearch').value = ''; await fillSurahs();
}
async function playFrom(n) {
  const files = curFiles.length ? curFiles : await filesFor(curVer); const sub = `${rName(curRec)}${curRec.versions.length > 1 ? ` · ${curVer.label.split(' — ')[0]}` : ''}`;
  const queue = files.map((f) => ({ url: f.url, kind: 'quran', title: `${L === 'ar' ? 'سورة ' : ''}${sName(f.n)}`, sub }));
  await chrome.storage.local.set({ lastReciter: { id: curRec.id, ver: curVer.id } });
  await cmd({ type: 'P_PLAY', queue, index: Math.max(0, files.findIndex((f) => f.n === n)) });
}
// ---- Series (Ahmed Amer: Seerah, Companions, Quran stories…) ----
let series = [];
function showEps(x) {
  $('seriesList').hidden = true; $('epsBox').hidden = false; $('epsTitle').textContent = x.title; const ul = $('epsList'); ul.textContent = '';
  x.eps.forEach((e, i) => { const li = document.createElement('li'); const b = document.createElement('button'); b.className = 'lesson-play'; b.innerHTML = svg('play', 14, true);
    const m = document.createElement('div'); m.className = 'lesson-meta'; const ti = document.createElement('strong'); ti.textContent = `${num(L, i + 1)}. ${e.title}`; const sm = document.createElement('small'); sm.className = 'muted'; sm.textContent = fmt(e.s); m.append(ti, sm); li.append(b, m); ul.append(li);
    b.onclick = () => cmd({ type: 'P_PLAY', index: i, queue: x.eps.map((ep, k) => ({ url: ep.url, kind: 'lesson', title: ep.title, sub: `${x.title} · ${k + 1}/${x.eps.length}` })) }); });
}
async function loadSeries() {
  $('seriesMsg').textContent = T().loadingList;
  try { const j = await cached('noor.series', `${BASE}/api/v1/series`, 24); series = j.items || []; $('seriesBy').textContent = `${j.lecturer || ''} — ${T().seriesSrc}`; const ul = $('seriesList'); ul.textContent = '';
    for (const x of series) { const li = document.createElement('li'); const b = document.createElement('button'); b.className = 'lesson-play'; b.innerHTML = svg('play', 14, true);
      const m = document.createElement('div'); m.className = 'lesson-meta'; const ti = document.createElement('strong'); ti.textContent = x.title; const sm = document.createElement('small'); sm.className = 'muted'; sm.textContent = `${num(L, x.eps.length)} ${T().eps} · ${x.about}`; m.append(ti, sm); li.append(b, m); ul.append(li);
      li.style.cursor = 'pointer'; m.onclick = () => showEps(x);
      b.onclick = () => cmd({ type: 'P_PLAY', index: 0, queue: x.eps.map((ep, k) => ({ url: ep.url, kind: 'lesson', title: ep.title, sub: `${x.title} · ${k + 1}/${x.eps.length}` })) }); }
    $('seriesMsg').textContent = '';
  } catch { $('seriesMsg').textContent = T().loadErr; }
}
// ---- Lessons ----
async function loadLessons(reset) {
  const lang = $('lessonLang').value; if (reset) { lessonPage = 1; $('lessonList').textContent = ''; }
  $('lessonMsg').textContent = T().loadingList; $('lessonMore').hidden = true;
  try {
    const j = await cached(`ih.lessons.${lang}.${lessonCat}.${lessonPage}`, `${BASE}/api/v1/lessons?lang=${lang}&page=${lessonPage}${lessonCat ? `&cat=${lessonCat}` : ''}`, 6);
    const cats = $('lessonCats'); if (reset) { cats.textContent = ''; if ((j.cats || []).length) { const all = [[0, T().latest], ...j.cats]; for (const [id, title] of all) { const b = document.createElement('button'); b.className = `chip${id === lessonCat ? ' on' : ''}`; b.textContent = title; b.onclick = () => { lessonCat = id; loadLessons(true); }; cats.append(b); } } }
    for (const x of j.items || []) {
      const li = document.createElement('li'); const btn = document.createElement('button'); btn.className = 'lesson-play'; btn.innerHTML = svg('play', 14, true);
      const meta = document.createElement('div'); meta.className = 'lesson-meta'; const ti = document.createElement('strong'); ti.textContent = x.title; const by = document.createElement('small'); by.className = 'muted';
      by.textContent = [x.by?.join('، '), x.files.length > 1 ? `${num(L, x.files.length)} ${T().parts}` : ''].filter(Boolean).join(' · ');
      meta.append(ti, by); li.append(btn, meta); $('lessonList').append(li);
      btn.onclick = () => cmd({ type: 'P_PLAY', index: 0, queue: x.files.map((f, k) => ({ url: f.url, kind: 'lesson', title: x.title, sub: [x.by?.[0], x.files.length > 1 ? `${k + 1}/${x.files.length}` : ''].filter(Boolean).join(' · ') })) });
    }
    $('lessonMsg').textContent = !$('lessonList').children.length ? T().empty : ''; $('lessonMore').hidden = !(j.pages > lessonPage);
  } catch { $('lessonMsg').textContent = T().loadErr; }
}
export async function initListen(lang) {
  L = lang;
  const ll = $('lessonLang'); if (!ll.dataset.set) { ll.value = ['ar', 'en', 'tr', 'id', 'ur'].includes(lang) ? lang : 'ar'; ll.dataset.set = '1'; }
  if (!reciters.length) await loadReciters(); else fillReciters();
  const last = (await chrome.storage.local.get('lastReciter')).lastReciter; const lr = last && reciters.find((r) => r.id === last.id);
  if (lr && !curRec) { /* stay on the list; the last reciter is one tap away in favourites or search */ }
  const s = await chrome.runtime.sendMessage({ type: 'P_STATE' }).catch(() => null);
  if (s) render(s); else { const p = (await chrome.storage.local.get('player')).player; render(p?.queue?.length ? { track: p.queue[p.index], playing: false, time: p.time, duration: 0, rate: p.rate } : null); if (p?.queue?.length) $('plToggle').onclick = () => cmd({ type: 'P_PLAY', queue: p.queue, index: p.index, startAt: p.time, rate: p.rate }); }
}
export function bindListen(getLang) {
  chrome.runtime.onMessage.addListener((m) => { if (m?.type === 'P_UPDATE') render(m.state); });
  $('plToggle').onclick = () => cmd({ type: 'P_TOGGLE' });
  $('plPrev').onclick = () => cmd({ type: 'P_PREV' }); $('plNext').onclick = () => cmd({ type: 'P_NEXT' });
  $('plBack').onclick = () => cmd({ type: 'P_SEEK', delta: -15 }); $('plFwd').onclick = () => cmd({ type: 'P_SEEK', delta: 15 });
  $('plStop').onclick = () => cmd({ type: 'P_STOP' });
  $('plRate').onchange = (e) => cmd({ type: 'P_RATE', rate: Number(e.target.value) });
  $('plSeek').addEventListener('input', () => { seeking = true; if (state?.duration) $('plCur').textContent = fmt((Number($('plSeek').value) / 1000) * state.duration); });
  $('plSeek').addEventListener('change', () => { seeking = false; cmd({ type: 'P_SEEK', to: Number($('plSeek').value) / 1000 }); });
  $('recSearch').addEventListener('input', fillReciters);
  $('recMore').onclick = () => { shown = reciters.length; fillReciters(); };
  $('recBack').onclick = () => { $('recPage').hidden = true; $('recBrowse').hidden = false; fillReciters(); };
  $('recVersion').onchange = async (e) => { curVer = curRec.versions.find((v) => v.id === e.target.value) || curVer; await fillSurahs(); };
  $('surahSearch').addEventListener('input', () => { const q = fold($('surahSearch').value.trim()); document.querySelectorAll('#surahList li').forEach((li) => { li.hidden = Boolean(q) && !fold(li.textContent).includes(q); }); });
  $('recStar').onclick = async () => { favs = favs.includes(curRec.id) ? favs.filter((x) => x !== curRec.id) : [curRec.id, ...favs].slice(0, 12); await chrome.storage.local.set({ favReciters: favs }); setStar(); };
  const TABS = [['segQ', 'tabQ'], ['segR', 'tabR'], ['segL', 'tabL'], ['segD', 'tabD']];
  const seg = (k) => { for (const [b, t] of TABS) { $(b).classList.toggle('on', b === k); $(t).classList.toggle('hidden', b !== k); }
    try { localStorage.setItem('noor.tab', k); } catch { /* ignore */ }
    if (k === 'segL') { if (!$('lessonList').children.length) loadLessons(true); if (!series.length) loadSeries(); } if (k === 'segR') loadRadio(); };
  for (const [b] of TABS) $(b).onclick = () => seg(b);
  let t0 = 'segQ'; try { t0 = localStorage.getItem('noor.tab') || 'segQ'; } catch { /* ignore */ } if (!TABS.some(([b]) => b === t0)) t0 = 'segQ'; seg(t0);
  $('epsBack').onclick = () => { $('epsBox').hidden = true; $('seriesList').hidden = false; };
  $('lessonLang').onchange = () => { lessonCat = 0; loadLessons(true); };
  $('lessonMore').onclick = () => { lessonPage += 1; loadLessons(false); };
  void getLang;
}
