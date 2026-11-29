// Offscreen document: plays the adhan streamed from the Noor Li Ummi site (recordings it hosts with a documented licence),
// and the Quran / lesson player (lib/player-core.js), so listening continues after the popup closes.
// If the device is offline when the adhan is due, a short gentle tone is played instead.
import { createPlayer } from '../lib/player-core.js';
const player = createPlayer(document.getElementById('playerAudio'), (v) => chrome.runtime.sendMessage({ type: 'P_SAVE', v }).catch(() => {}));
function chime() {
  try {
    const ctx = new AudioContext();
    [523.25, 659.25, 783.99].forEach((f, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = f; const t = ctx.currentTime + i * 0.25; g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.65); });
  } catch { /* ignore */ }
}
const adhan = document.getElementById('adhanAudio');
const done = () => chrome.runtime.sendMessage({ type: 'ADHAN_DONE' }).catch(() => {});
adhan.addEventListener('ended', () => { player.resumeAfterAdhan(); done(); });
chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  if (msg?.type === 'STOP_ADHAN_NOW') { adhan.pause(); adhan.currentTime = 0; player.resumeAfterAdhan(); return; }
  if (msg?.type === 'PLAY_ADHAN') {
    player.pauseForAdhan();
    adhan.volume = Math.min(1, Math.max(0, Number(msg.volume ?? 0.8)));
    adhan.src = msg.src; adhan.play().catch(() => { chime(); player.resumeAfterAdhan(); done(); });
    adhan.onerror = () => { chime(); player.resumeAfterAdhan(); done(); };
    return;
  }
  if (typeof msg?.type === 'string' && msg.type.startsWith('P_') && msg.type !== 'P_UPDATE' && msg.type !== 'P_ENSURE') { reply(player.handle(msg)); }
});
