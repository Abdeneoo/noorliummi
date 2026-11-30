// نور لأمي — Windows: what only the desktop app has.
//   Phase 1: the first-run question «start with Windows?».
//   Phase 2: the tray — its tooltip and first line show the next prayer and the time left; its menu stops the adhan
//            (while it plays) and mutes for 30/60/90 minutes, in the user's language.
//   Phase 3: the settings screen — a «start with Windows» switch; the two browser-only items (the toolbar counter and
//            the right-click search tip) are hidden.
//   Phase 4: listening — the media keys and Windows' media controls (Media Session) drive the extension's player, and the
//            tray menu has play/pause and a sleep timer (15/30/60/90 minutes).
//   Phase 5: the site opens in the app's library window (tray «المكتبة», the footer links, About's links); an optional
//            Ctrl+Alt+N searches the site for the copied text; an «About» card (version, sources, privacy, licence).
// Starting with Windows is off until the user says yes (WINDOWS_HANDOFF §4); it then starts hidden in the tray.
import { placeOf } from './lib/engine.js';
import { BASE, getSettings, saveSettings } from './lib/config.js';
import { t as dict, num, locale } from './lib/i18n.js';
import { nextLine, sitePath } from './tray-logic.js';
import { ALL_ACTIONS, mediaPlan, messageFor } from './media-logic.js';

const { invoke } = window.__TAURI__.core;
const { listen } = window.__TAURI__.event;
// «app» wording (not from the extension), awaiting review by native speakers like the rest of the tr/id/ur interface.
const TXT = {
  ar: { library: 'المكتبة (موقع نور لأمي)', shortcut: 'اختصار البحث Ctrl+Alt+N: انسخ أي نص ثم اضغط الاختصار للبحث عنه في نور لأمي', busy: 'الاختصار مستخدم في برنامج آخر', about: 'عن التطبيق', version: 'الإصدار', sources: 'المصادر والتراخيص', privacy: 'الخصوصية', code: 'الكود المصدري (GitHub)', lic: 'الكود مفتوح بترخيص AGPL-3.0، والمحتوى بتراخيص مصادره، والاسم والشعار والإهداء خارج الترخيص.', sleep: 'مؤقت النوم', stopsIn: 'يتوقف التشغيل بعد', cancel: 'إلغاء', autostart: 'تشغيل «نور لأمي» مع ويندوز (مخفيًا بجانب الساعة)', ask: 'تشغيل «نور لأمي» مع ويندوز؟ يبدأ مخفيًا بجانب الساعة ليؤذّن ويذكّرك في وقتك.', yes: 'نعم', no: 'لاحقًا', open: 'فتح نور لأمي', mute: 'كتم مؤقت (اجتماع)', min: (m) => `${num('ar', m)} دقيقة`, unmute: 'إلغاء الكتم', quit: 'خروج', in: (x) => `بعد ${x}`, muted: 'مكتوم حتى' },
  en: { library: 'Library (the Noor Li Ummi site)', shortcut: 'Search shortcut Ctrl+Alt+N: copy any text, then press it to search Noor Li Ummi', busy: 'Another program already uses this shortcut', about: 'About', version: 'Version', sources: 'Sources and licences', privacy: 'Privacy', code: 'Source code (GitHub)', lic: 'The code is open source under AGPL-3.0; the content is under its sources’ licences; the name, logo and dedication are not covered by the licence.', sleep: 'Sleep timer', stopsIn: 'Stops in', cancel: 'Cancel', autostart: 'Start with Windows (hidden by the clock)', ask: 'Start Noor Li Ummi with Windows? It starts hidden by the clock, to call the adhan and remind you on time.', yes: 'Yes', no: 'Not now', open: 'Open Noor Li Ummi', mute: 'Mute (meeting)', min: (m) => `${m} minutes`, unmute: 'Unmute', quit: 'Quit', in: (x) => `in ${x}`, muted: 'Muted until' },
  tr: { library: 'Kütüphane (Noor Li Ummi sitesi)', shortcut: 'Arama kısayolu Ctrl+Alt+N: bir metni kopyalayın, sonra kısayola basarak Noor Li Ummi’de arayın', busy: 'Bu kısayolu başka bir program kullanıyor', about: 'Hakkında', version: 'Sürüm', sources: 'Kaynaklar ve lisanslar', privacy: 'Gizlilik', code: 'Kaynak kodu (GitHub)', lic: 'Kod AGPL-3.0 lisanslı açık kaynaktır; içerik kaynaklarının lisanslarına tabidir; ad, logo ve ithaf lisans kapsamında değildir.', sleep: 'Uyku zamanlayıcısı', stopsIn: 'Durma:', cancel: 'İptal', autostart: 'Windows ile başlat (saatin yanında gizli)', ask: 'Noor Li Ummi Windows ile başlasın mı? Saatin yanında gizli başlar; ezanı ve hatırlatmaları vaktinde verir.', yes: 'Evet', no: 'Şimdi değil', open: 'Noor Li Ummi’yi aç', mute: 'Sessize al (toplantı)', min: (m) => `${m} dakika`, unmute: 'Sesi aç', quit: 'Çıkış', in: (x) => `${x} sonra`, muted: 'Sessiz:' },
  id: { library: 'Perpustakaan (situs Noor Li Ummi)', shortcut: 'Pintasan pencarian Ctrl+Alt+N: salin teks apa saja, lalu tekan pintasan untuk mencarinya di Noor Li Ummi', busy: 'Pintasan ini sudah dipakai program lain', about: 'Tentang', version: 'Versi', sources: 'Sumber dan lisensi', privacy: 'Privasi', code: 'Kode sumber (GitHub)', lic: 'Kode bersifat terbuka dengan lisensi AGPL-3.0; konten mengikuti lisensi sumbernya; nama, logo, dan persembahan tidak termasuk dalam lisensi.', sleep: 'Pengatur waktu tidur', stopsIn: 'Berhenti dalam', cancel: 'Batal', autostart: 'Jalankan bersama Windows (tersembunyi di dekat jam)', ask: 'Jalankan Noor Li Ummi bersama Windows? Aplikasi mulai tersembunyi di dekat jam untuk azan dan pengingat tepat waktu.', yes: 'Ya', no: 'Nanti', open: 'Buka Noor Li Ummi', mute: 'Bisukan (rapat)', min: (m) => `${m} menit`, unmute: 'Aktifkan suara', quit: 'Keluar', in: (x) => `${x} lagi`, muted: 'Dibisukan sampai' },
  ur: { library: 'لائبریری (نور لأمي کی ویب سائٹ)', shortcut: 'تلاش کا شارٹ کٹ Ctrl+Alt+N: کوئی بھی متن کاپی کریں، پھر شارٹ کٹ دبا کر نور لأمي میں تلاش کریں', busy: 'یہ شارٹ کٹ کوئی اور پروگرام استعمال کر رہا ہے', about: 'ایپ کے بارے میں', version: 'ورژن', sources: 'ماخذ اور لائسنس', privacy: 'رازداری', code: 'سورس کوڈ (GitHub)', lic: 'کوڈ AGPL-3.0 لائسنس کے تحت اوپن سورس ہے؛ مواد اپنے ماخذ کے لائسنس کے تحت ہے؛ نام، لوگو اور انتساب لائسنس میں شامل نہیں۔', sleep: 'سلیپ ٹائمر', stopsIn: 'رک جائے گا:', cancel: 'منسوخ', autostart: 'ونڈوز کے ساتھ شروع کریں (گھڑی کے پاس چھپا ہوا)', ask: 'کیا نور لأمي ونڈوز کے ساتھ شروع ہو؟ یہ گھڑی کے پاس چھپا ہوا شروع ہوگا تاکہ وقت پر اذان اور یاد دہانی دے۔', yes: 'ہاں', no: 'ابھی نہیں', open: 'نور لأمي کھولیں', mute: 'عارضی خاموشی (میٹنگ)', min: (m) => `${m} منٹ`, unmute: 'خاموشی ختم کریں', quit: 'باہر نکلیں', in: (x) => `${x} میں`, muted: 'خاموش تا' },
};
const langOf = (s) => (TXT[s?.lang] ? s.lang : 'ar');

// ---- phase 1: «start with Windows?» ----
const KEY = 'desktop.autostartAsked';
async function askAutostart() {
  const got = await chrome.storage.local.get([KEY, 'settings']);
  if (got[KEY]) return;
  const lang = langOf(got.settings);
  const { ask: q, yes, no } = TXT[lang];
  const bar = document.createElement('div');
  bar.setAttribute('role', 'dialog');
  bar.dir = lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
  bar.style.cssText = 'position:fixed;inset:auto 8px 8px 8px;z-index:9999;padding:10px 12px;border-radius:12px;background:#103D32;color:#F8F6F0;border:1px solid #C6A66B;font:14px/1.5 system-ui,sans-serif;box-shadow:0 6px 24px #0008';
  const p = document.createElement('p'); p.style.margin = '0 0 8px'; p.textContent = q;
  const mk = (label, primary) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = `margin-inline-end:8px;padding:4px 14px;border-radius:8px;border:1px solid #C6A66B;cursor:pointer;${primary ? 'background:#C6A66B;color:#141C19' : 'background:transparent;color:#F8F6F0'}`; return b; };
  const by = mk(yes, true); const bn = mk(no, false);
  by.onclick = async () => { try { await invoke('autostart_set', { on: true }); } catch (e) { console.error('autostart', e); } await chrome.storage.local.set({ [KEY]: 'yes' }); bar.remove(); };
  bn.onclick = async () => { await chrome.storage.local.set({ [KEY]: 'no' }); bar.remove(); };
  bar.append(p, by, bn);
  document.body.append(bar);
}

// ---- phase 2: the tray ----
let busy = false;
async function updateTray() {
  if (busy) return; busy = true;
  try {
    const s = await getSettings(); const l = langOf(s); const x = TXT[l]; const D = dict(l);
    const { adhanPlaying } = await chrome.storage.local.get('adhanPlaying');
    const { line } = nextLine(s, l, x.in, Date.now(), placeOf(s).tz);
    const muted = Boolean(s.muteUntil && Date.now() < s.muteUntil);
    const until = muted ? ` · ${x.muted} ${new Date(s.muteUntil).toLocaleTimeString(locale(l), { hour: 'numeric', minute: '2-digit' })}` : '';
    const t = player?.track; const sleeping = sleepAt > Date.now();
    const nowLine = t ? `\n${player.playing ? '▶' : '⏸'} ${t.title}` : '';
    const sleepLine = sleeping ? `\n${x.stopsIn} ${num(l, Math.ceil((sleepAt - Date.now()) / 60000))} ${D.m}` : '';
    await invoke('set_tray', {
      tooltip: `${D.brand}\n${line}${until}${nowLine}${sleepLine}`.slice(0, 127),
      text: { next: line, open: x.open, library: x.library, play: `⏯ ${t ? t.title : D.playPause || ''}`.slice(0, 60), stop: D.stopAdhanNow || '⏹', mute: x.mute, m30: x.min(30), m60: x.min(60), m90: x.min(90), unmute: x.unmute,
        sleep: x.sleep, s15: x.min(15), s30: x.min(30), s60: x.min(60), s90: x.min(90), s0: x.cancel, quit: x.quit },
      enabled: { stop: Boolean(adhanPlaying), unmute: muted, play: Boolean(t), s0: sleeping },
    });
  } catch (e) { console.error('tray', e); } finally { busy = false; }
}

// ---- phase 4: listening ----
let player = null; // the extension player's last state (P_UPDATE)
let sleepAt = 0;
const ms = navigator.mediaSession;
function applyMedia(st) {
  const had = player?.track?.url; player = st;
  const plan = mediaPlan(st, 'نور لأمي — Noor Li Ummi');
  if (ms) {
    if (!plan.active) { ms.metadata = null; ms.playbackState = 'none'; }
    else {
      if (!ms.metadata || ms.metadata.title !== plan.title || ms.metadata.artist !== plan.artist) ms.metadata = new MediaMetadata({ title: plan.title, artist: plan.artist, album: plan.album, artwork: [{ src: '/icons/icon128.png', sizes: '128x128', type: 'image/png' }] });
      ms.playbackState = plan.playing ? 'playing' : 'paused';
      for (const a of ALL_ACTIONS) {
        try { ms.setActionHandler(a, plan.actions.includes(a) ? () => { const m = messageFor(a, player?.playing); if (m) chrome.runtime.sendMessage(m); } : null); } catch { /* not supported */ }
      }
      try { ms.setPositionState(plan.position || undefined); } catch { /* bad values */ }
    }
  }
  if (had !== st?.track?.url || !st?.track) updateTray();
}
chrome.runtime.onMessage.addListener((msg) => { if (msg?.type === 'P_UPDATE') applyMedia(msg.state); });
chrome.runtime.sendMessage({ type: 'P_STATE' }).then((st) => { if (st && st.queue) applyMedia(st); }).catch(() => {});
let lastPlaying = null;
setInterval(() => { if (player && player.playing !== lastPlaying) { lastPlaying = player.playing; updateTray(); } }, 2000);
// Sleep timer: stops whatever plays at the chosen time (checked by the native clock too, so a hidden window is on time).
function checkSleep() { if (sleepAt && Date.now() >= sleepAt) { sleepAt = 0; chrome.runtime.sendMessage({ type: 'P_STOP' }); updateTray(); } }
listen('noor://tick', checkSleep);

listen('noor://tray', async ({ payload: { action, minutes } }) => {
  if (action === 'library') { invoke('open_library', { url: BASE + sitePath('sections', langOf(await getSettings())) }).catch((e) => console.error('library', e)); return; }
  if (action === 'stop') chrome.runtime.sendMessage({ type: 'STOP_ADHAN' });
  if (action === 'play') chrome.runtime.sendMessage({ type: 'P_TOGGLE' });
  if (action === 'sleep') { sleepAt = minutes ? Date.now() + minutes * 60000 : 0; if (sleepAt) setTimeout(checkSleep, minutes * 60000 + 500); }
  if (action === 'mute') { const s = await getSettings(); s.muteUntil = minutes ? Date.now() + minutes * 60000 : 0; await saveSettings(s); }
  updateTray();
});
window.addEventListener('noor-minute', updateTray); // the extension's once-a-minute badge
listen('noor://resume', updateTray);
chrome.storage.onChanged.addListener((ch) => { if (ch.settings || ch.adhanPlaying) updateTray(); });

// ---- phase 3: the settings screen ----
async function desktopSettings() {
  const lang = langOf(await getSettings());
  // Browser-only: the counter on the toolbar icon (the tray shows the next prayer) and right-click search.
  document.getElementById('badgeToggle')?.closest('.field')?.setAttribute('hidden', '');
  document.querySelector('[data-t="searchTip"]')?.setAttribute('hidden', '');
  const after = document.getElementById('langSelect')?.closest('.field'); if (!after || document.getElementById('autostartToggle')) return;
  const row = document.createElement('label'); row.className = 'field row';
  const span = document.createElement('span'); span.textContent = TXT[lang].autostart;
  const box = document.createElement('input'); box.type = 'checkbox'; box.id = 'autostartToggle';
  try { box.checked = await invoke('autostart_get'); } catch { box.checked = false; }
  box.addEventListener('change', async () => {
    try { box.checked = await invoke('autostart_set', { on: box.checked }); await chrome.storage.local.set({ [KEY]: box.checked ? 'yes' : 'no' }); document.querySelector('[role="dialog"]')?.remove(); }
    catch (e) { console.error('autostart', e); box.checked = !box.checked; }
  });
  row.append(span, box); after.after(row);
  const sc = searchRow(lang); row.after(sc.row);
  const ab = aboutCard(lang); document.querySelector('[data-t="note"]')?.after(ab.card);
  chrome.storage.onChanged.addListener((ch) => {
    if (!ch.settings) return; const l = langOf(ch.settings.newValue);
    span.textContent = TXT[l].autostart; sc.relabel(l); ab.relabel(l); applyShortcut();
  });
}

// ---- phase 5: the search shortcut (off until the user turns it on) and «About» ----
const SC = 'desktop.searchShortcut';
let scError = '';
async function applyShortcut() {
  const got = await chrome.storage.local.get([SC, 'settings']); const on = got[SC] === 'on';
  try { scError = ''; return await invoke('set_search_shortcut', { on, base: BASE + sitePath('search', langOf(got.settings)) }) === on; }
  catch (e) { console.error('shortcut', e); scError = TXT[langOf(got.settings)].busy; return false; }
}
function searchRow(lang) {
  const row = document.createElement('label'); row.className = 'field row';
  const span = document.createElement('span'); const box = document.createElement('input'); box.type = 'checkbox'; box.id = 'searchShortcutToggle';
  const err = document.createElement('small'); err.className = 'muted small'; err.style.display = 'block';
  const wrap = document.createElement('span'); wrap.append(span, err);
  const relabel = (l) => { span.textContent = TXT[l].shortcut; };
  relabel(lang);
  chrome.storage.local.get(SC).then((g) => { box.checked = g[SC] === 'on'; });
  box.addEventListener('change', async () => {
    await chrome.storage.local.set({ [SC]: box.checked ? 'on' : 'off' });
    const ok = await applyShortcut(); err.textContent = scError;
    if (!ok && box.checked) { box.checked = false; await chrome.storage.local.set({ [SC]: 'off' }); }
  });
  row.append(wrap, box);
  return { row, relabel };
}
function aboutCard(lang) {
  const card = document.createElement('div'); card.className = 'field'; card.id = 'desktopAbout';
  const h = document.createElement('strong'); const ver = document.createElement('p'); ver.className = 'muted small';
  const links = document.createElement('p'); links.className = 'small';
  const lic = document.createElement('p'); lic.className = 'muted small';
  let version = ''; let cur = lang;
  const relabel = (l) => {
    cur = l; const x = TXT[l]; h.textContent = x.about;
    ver.textContent = `${dict(l).brand} — ${x.version} ${version}`;
    links.replaceChildren(...[[x.sources, BASE + sitePath('sources', l)], [x.privacy, BASE + sitePath('privacy', l)], [x.code, 'https://github.com/Abdeneoo/noorliummi']]
      .flatMap(([t, href], i) => { const a = document.createElement('a'); a.href = href; a.textContent = t; return i ? [' · ', a] : [a]; }));
    lic.textContent = x.lic;
  };
  window.__TAURI__.app.getVersion().then((v) => { version = v; relabel(cur); }).catch(() => {});
  relabel(lang); card.append(h, ver, links, lic);
  return { card, relabel };
}

askAutostart();
desktopSettings();
applyShortcut();
updateTray();
