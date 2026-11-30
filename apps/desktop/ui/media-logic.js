// نور لأمي — Windows: what the media keys and Windows' media controls (the Media Session) may do with what is playing,
// from the extension player's state (lib/player-core.js, P_UPDATE). Kept apart from desktop.js so it can be tested.
// إذاعة نور لأمي is a live broadcast: no seeking, no skipping, no position (ANDROID_PHASE7 §1, WINDOWS_HANDOFF §6).

/** Actions offered for a state; any other action is switched off (handler null). */
export function mediaPlan(st, album) {
  const t = st && st.track;
  if (!t) return { active: false, actions: [] };
  const live = Boolean(st.live);
  const actions = ['play', 'pause', 'stop'];
  if (!live) {
    actions.push('seekbackward', 'seekforward', 'previoustrack');
    if (st.index + 1 < (st.queue || []).length) actions.push('nexttrack');
  }
  const position = !live && st.duration > 0 ? { duration: st.duration, position: Math.min(st.time || 0, st.duration), playbackRate: st.rate || 1 } : null;
  return { active: true, live, title: t.title || album, artist: t.sub || '', album, playing: Boolean(st.playing), actions, position };
}

/** The player message for a Media Session action (the same messages the extension's own buttons send). */
export function messageFor(action, playing) {
  switch (action) {
    case 'play': return playing ? null : { type: 'P_TOGGLE' };
    case 'pause': return playing ? { type: 'P_TOGGLE' } : null;
    case 'stop': return { type: 'P_STOP' };
    case 'seekbackward': return { type: 'P_SEEK', delta: -15 };
    case 'seekforward': return { type: 'P_SEEK', delta: 15 };
    case 'previoustrack': return { type: 'P_PREV' };
    case 'nexttrack': return { type: 'P_NEXT' };
    default: return null;
  }
}

export const ALL_ACTIONS = ['play', 'pause', 'stop', 'seekbackward', 'seekforward', 'previoustrack', 'nexttrack', 'seekto'];
