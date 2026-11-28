// The extension's audio player: Quran recitations and audio lessons, streamed from IslamHouse (the site's licensed sources).
// Runs where audio may keep playing after the popup closes: Chrome's offscreen document, or Firefox's background page.
// It cannot reach chrome.storage from the offscreen document, so `persist` saves the resume point through the service worker.
// The popup controls it with runtime messages P_PLAY / P_TOGGLE / P_SEEK / P_NEXT / P_PREV / P_STOP / P_STATE / P_RATE.
export function createPlayer(audio, persist) {
  let queue = []; let index = 0; let pausedForAdhan = false; let lastSave = 0;
  const track = () => queue[index] || null;
  const state = () => ({ queue: queue.map((t) => ({ title: t.title, sub: t.sub })), index, track: track(), playing: !audio.paused && !audio.ended, time: audio.currentTime || 0, duration: Number.isFinite(audio.duration) ? audio.duration : 0, rate: audio.playbackRate, loading: audio.readyState < 3 && !audio.paused, error: audio.error ? true : false });
  const save = (force) => { const now = Date.now(); if (!force && now - lastSave < 4000) return; lastSave = now; const t = track(); persist(t ? { queue, index, time: audio.currentTime || 0, rate: audio.playbackRate } : null); };
  const emit = () => { save(false); chrome.runtime.sendMessage({ type: 'P_UPDATE', state: state() }).catch(() => {}); };
  const load = (i, startAt = 0, autoplay = true) => {
    if (!queue[i]) return; index = i; audio.src = queue[i].url; audio.currentTime = 0;
    if (startAt) audio.addEventListener('loadedmetadata', () => { audio.currentTime = startAt; }, { once: true });
    if (autoplay) audio.play().catch(() => emit()); save(true); emit();
  };
  ['play', 'pause', 'loadedmetadata', 'waiting', 'playing', 'error', 'ratechange'].forEach((e) => audio.addEventListener(e, emit));
  audio.addEventListener('timeupdate', () => { if (Date.now() - lastSave > 4000) emit(); });
  audio.addEventListener('ended', () => { if (index + 1 < queue.length) load(index + 1); else { save(true); emit(); } });
  function handle(msg) {
    switch (msg?.type) {
      case 'P_PLAY': queue = (msg.queue || []).filter((t) => t && /^https:\/\//.test(t.url)); if (msg.rate) audio.playbackRate = msg.rate; load(Math.max(0, Math.min(queue.length - 1, msg.index || 0)), msg.startAt || 0); return state();
      case 'P_TOGGLE': if (!track()) return state(); if (audio.paused) audio.play().catch(() => {}); else audio.pause(); return state();
      case 'P_SEEK': if (msg.delta) audio.currentTime = Math.max(0, Math.min((audio.duration || 0) - 1, audio.currentTime + msg.delta)); else if (msg.to != null && audio.duration) audio.currentTime = msg.to * audio.duration; emit(); return state();
      case 'P_NEXT': if (index + 1 < queue.length) load(index + 1); return state();
      case 'P_PREV': if (audio.currentTime > 5 || index === 0) { audio.currentTime = 0; emit(); } else load(index - 1); return state();
      case 'P_RATE': audio.playbackRate = msg.rate || 1; return state();
      case 'P_STOP': audio.pause(); audio.removeAttribute('src'); audio.load(); queue = []; index = 0; save(true); emit(); return state();
      case 'P_STATE': return state();
      default: return undefined;
    }
  }
  return {
    handle,
    /** The adhan interrupts a recitation or lesson, which resumes when the adhan ends. */
    pauseForAdhan() { if (!audio.paused) { pausedForAdhan = true; audio.pause(); } },
    resumeAfterAdhan() { if (pausedForAdhan) { pausedForAdhan = false; audio.play().catch(() => {}); } },
  };
}
