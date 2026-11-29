// Listen view: choose a recitation (IslamHouse mushafs, by surah) or an audio lesson, and control the background player.
import { BASE } from '../lib/config.js';
import { SURAHS } from '../lib/surahs.js';
import { t as dict, num } from '../lib/i18n.js';
const $ = (id) => document.getElementById(id);
let L = 'ar'; let state = null; let albums = []; let lessonPage = 1; let lessonCat = 0; let seeking = false;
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
  $('plKind').textContent = tr ? (s.live ? '📻' : tr.kind === 'quran' ? '📖' : '🎓') : '🎧';
  $('playerCard').classList.toggle('live', !!s?.live);
  document.querySelectorAll('#radioList li').forEach((li) => li.classList.toggle('on-air', li.dataset.slug === s?.live));
  $('plToggle').textContent = s?.playing ? '⏸' : '▶'; $('plLoading').hidden = !s?.loading;
  if (!seeking) $('plSeek').value = s?.duration ? Math.round((s.time / s.duration) * 1000) : 0;
  $('plCur').textContent = fmt(s?.time); $('plDur').textContent = fmt(s?.duration);
  $('plRate').value = String(s?.rate || 1);
  ['plPrev', 'plBack', 'plToggle', 'plFwd', 'plNext', 'plStop', 'plSeek'].forEach((id) => { $(id).disabled = !tr; });
  const mini = $('miniPlayer'); mini.hidden = !tr; if (tr) { $('miniTitle').textContent = tr.title; $('miniIcon').textContent = s.playing ? '⏸' : '▶'; }
}
// ---- إذاعة نور لأمي ----
let stations = [];
async function loadRadio() {
  const ul = $('radioList'); const d = T();
  try { const j = await (await fetch(`${BASE}/api/radio`, { cache: 'no-store' })).json(); stations = (j.stations || []).filter((s) => s.kind === 'virtual' && s.status === 'active' && s.live); } catch { stations = []; }
  ul.textContent = '';
  if (!stations.length) { const li = document.createElement('li'); li.className = 'muted small'; li.textContent = d.offline || '—'; ul.append(li); return; }
  for (const s of stations) {
    const li = document.createElement('li'); li.dataset.slug = s.slug; const b = document.createElement('button'); b.type = 'button';
    const t = document.createElement('strong'); t.textContent = `▶ ${L === 'ar' || !s.title_en ? s.title_ar : s.title_en}`;
    const n = document.createElement('span'); n.className = 'now'; n.textContent = s.now ? `${d.onAir}: ${s.programme ? `${s.programme} — ` : ''}${s.now.title}` : '';
    b.append(t, n); b.onclick = () => { fetch(`${BASE}/api/radio/${s.slug}?listen=1`).catch(() => {}); cmd({ type: 'P_RADIO', slug: s.slug, api: `${BASE}/api/radio` }); };
    li.append(b); ul.append(li);
  }
  if (state) render(state);
}
// ---- Quran ----
function fillAlbums() {
  const f = $('mushafFilter').value.trim(); const sel = $('mushafSelect'); const cur = sel.value; sel.textContent = '';
  for (const a of albums.filter((x) => !f || x.title.includes(f))) sel.append(new Option(a.title, a.id));
  sel.value = cur && [...sel.options].some((o) => o.value === cur) ? cur : sel.options[0]?.value || '';
}
async function loadAlbums() {
  try { const j = await cached('ih.albums', `${BASE}/api/v1/albums`, 24); albums = (j.items || []).filter((x) => x.surahs >= 114 || x.surahs > 0); fillAlbums();
    const last = (await chrome.storage.local.get('lastAlbum')).lastAlbum; if (last && albums.some((a) => String(a.id) === String(last))) $('mushafSelect').value = String(last);
  } catch { $('mushafSelect').textContent = ''; $('mushafSelect').append(new Option(T().loadErr, '')); }
}
function fillSurahs() { const sel = $('surahSelect'); const cur = sel.value || '1'; sel.textContent = ''; SURAHS.forEach(([ar, tn], i) => sel.append(new Option(`${num(L, i + 1)}. ${L === 'ar' ? ar : `${tn} · ${ar}`}`, String(i + 1)))); sel.value = cur; }
async function playSurah() {
  const id = $('mushafSelect').value; const n = Number($('surahSelect').value); if (!id) return;
  $('playSurahBtn').disabled = true;
  try {
    const a = await cached(`ih.album.${id}`, `${BASE}/api/v1/album?id=${id}`, 72); await chrome.storage.local.set({ lastAlbum: id });
    const files = (a.files || []).filter((f) => f.n >= 1 && f.n <= 114).sort((x, y) => x.n - y.n);
    const queue = files.map((f) => ({ url: f.url, kind: 'quran', title: `${L === 'ar' ? 'سورة ' : ''}${L === 'ar' ? SURAHS[f.n - 1][0] : SURAHS[f.n - 1][1]}`, sub: a.title }));
    const i = Math.max(0, files.findIndex((f) => f.n === n));
    await cmd({ type: 'P_PLAY', queue, index: i });
  } catch { $('plSub').textContent = T().loadErr; } finally { $('playSurahBtn').disabled = false; }
}
// ---- Series (Ahmed Amer: Seerah, Companions, Quran stories…) ----
let series = [];
function showEps(x) {
  $('seriesList').hidden = true; $('epsBox').hidden = false; $('epsTitle').textContent = x.title; const ul = $('epsList'); ul.textContent = '';
  x.eps.forEach((e, i) => { const li = document.createElement('li'); const b = document.createElement('button'); b.className = 'lesson-play'; b.textContent = '▶';
    const m = document.createElement('div'); m.className = 'lesson-meta'; const ti = document.createElement('strong'); ti.textContent = `${num(L, i + 1)}. ${e.title}`; const sm = document.createElement('small'); sm.className = 'muted'; sm.textContent = fmt(e.s); m.append(ti, sm); li.append(b, m); ul.append(li);
    b.onclick = () => cmd({ type: 'P_PLAY', index: i, queue: x.eps.map((ep, k) => ({ url: ep.url, kind: 'lesson', title: ep.title, sub: `${x.title} · ${k + 1}/${x.eps.length}` })) }); });
}
async function loadSeries() {
  $('seriesMsg').textContent = T().loadingList;
  try { const j = await cached('noor.series', `${BASE}/api/v1/series`, 24); series = j.items || []; $('seriesBy').textContent = `${j.lecturer || ''} — ${T().seriesSrc}`; const ul = $('seriesList'); ul.textContent = '';
    for (const x of series) { const li = document.createElement('li'); const b = document.createElement('button'); b.className = 'lesson-play'; b.textContent = '▶';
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
      const li = document.createElement('li'); const btn = document.createElement('button'); btn.className = 'lesson-play'; btn.textContent = '▶';
      const meta = document.createElement('div'); meta.className = 'lesson-meta'; const ti = document.createElement('strong'); ti.textContent = x.title; const by = document.createElement('small'); by.className = 'muted';
      by.textContent = [x.by?.join('، '), x.files.length > 1 ? `${num(L, x.files.length)} ${T().parts}` : ''].filter(Boolean).join(' · ');
      meta.append(ti, by); li.append(btn, meta); $('lessonList').append(li);
      btn.onclick = () => cmd({ type: 'P_PLAY', index: 0, queue: x.files.map((f, k) => ({ url: f.url, kind: 'lesson', title: x.title, sub: [x.by?.[0], x.files.length > 1 ? `${k + 1}/${x.files.length}` : ''].filter(Boolean).join(' · ') })) });
    }
    $('lessonMsg').textContent = !$('lessonList').children.length ? T().empty : ''; $('lessonMore').hidden = !(j.pages > lessonPage);
  } catch { $('lessonMsg').textContent = T().loadErr; }
}
export async function initListen(lang) {
  L = lang; fillSurahs();
  const ll = $('lessonLang'); if (!ll.dataset.set) { ll.value = ['ar', 'en', 'tr', 'id', 'ur'].includes(lang) ? lang : 'ar'; ll.dataset.set = '1'; }
  if (!albums.length) loadAlbums(); else fillAlbums();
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
  // Live radio: the broadcaster's official player in a small window (their streams cannot be embedded elsewhere).
  document.querySelectorAll('[data-radio]').forEach((b) => { b.onclick = () => { chrome.runtime.sendMessage({ type: 'P_STATE' }).then((st) => { if (st?.playing) cmd({ type: 'P_TOGGLE' }); }).catch(() => {}); chrome.windows.create({ url: b.dataset.radio, type: 'popup', width: 460, height: 720 }); }; });
  $('mushafFilter').addEventListener('input', fillAlbums);
  $('playSurahBtn').onclick = playSurah;
  const seg = (k) => { for (const [b, t] of [['segQ', 'tabQ'], ['segS', 'tabS'], ['segL', 'tabL'], ['segR', 'tabR']]) { $(b).classList.toggle('on', b === k); $(t).classList.toggle('hidden', b !== k); }
    if (k === 'segL' && !$('lessonList').children.length) loadLessons(true); if (k === 'segS' && !series.length) loadSeries(); if (k === 'segR') loadRadio(); };
  $('segQ').onclick = () => seg('segQ'); $('segS').onclick = () => seg('segS'); $('segL').onclick = () => seg('segL'); $('segR').onclick = () => seg('segR');
  $('epsBack').onclick = () => { $('epsBox').hidden = true; $('seriesList').hidden = false; };
  $('lessonLang').onchange = () => { lessonCat = 0; loadLessons(true); };
  $('lessonMore').onclick = () => { lessonPage += 1; loadLessons(false); };
  $('miniPlayer').onclick = (e) => { if (e.target.id === 'miniIcon') { e.stopPropagation(); cmd({ type: 'P_TOGGLE' }); return; } document.dispatchEvent(new CustomEvent('noor:view', { detail: 'listen' })); };
  void getLang;
}
