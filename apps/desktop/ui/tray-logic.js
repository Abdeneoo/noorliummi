// نور لأمي — Windows: the tray's next-prayer line, kept apart from desktop.js so it can be tested without Tauri.
import { NAMES, PRAYERS, timesFor } from './lib/engine.js';
import { PN, XL } from './lib/xlang.js';
import { t as dict, num, locale } from './lib/i18n.js';

export const pname = (p, l) => (XL.includes(l) ? PN[l][p] : NAMES[p][l === 'ar' ? 'ar' : 'en']);

/** The next prayer (sunrise is not one), computed on the device by the extension's prayer engine. */
export function nextPrayer(s, now = Date.now()) {
  const today = timesFor(s, new Date(now), 0);
  const p = PRAYERS.find((x) => today[x] > now);
  return p ? { p, at: today[p] } : { p: 'fajr', at: timesFor(s, new Date(now), 1).fajr };
}

/** Time left as h:mm, or «N min» under an hour, in the user's digits. */
export function left(ms, l) {
  const m = Math.max(0, Math.ceil(ms / 60000)); const h = Math.floor(m / 60);
  return num(l, h ? `${h}:${String(m % 60).padStart(2, '0')}` : `${m} ${dict(l).m}`);
}

/** A page of the site in the user's language (the paths the site has: privacy and sources exist in ar and en only). */
export function sitePath(kind, l) {
  if (kind === 'sections') return l === 'ar' ? '/sections' : l === 'en' ? '/en/tools' : `/${l}/sections`;
  if (kind === 'search') return l === 'ar' ? '/search' : `/${l}/search`;
  return l === 'ar' ? `/${kind}` : `/en/${kind}`; // privacy, sources
}

/** Where a link in the app goes: 'library' (noorliummi.io, inside the app), 'browser' (any other https page), or null. */
export function linkTarget(href) {
  let u; try { u = new URL(href); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  return /^(www\.)?noorliummi\.io$/.test(u.hostname) ? 'library' : 'browser';
}

/** «Next prayer: Asr 3:16 PM (in 1:05)» in the user's language, shown in the place's own time zone. */
export function nextLine(s, l, inWords, now = Date.now(), tz) {
  const n = nextPrayer(s, now);
  const time = new Date(n.at).toLocaleTimeString(locale(l), { hour: 'numeric', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) });
  return { ...n, line: `${dict(l).next}: ${pname(n.p, l)} ${time} (${inWords(left(n.at - now, l))})` };
}
