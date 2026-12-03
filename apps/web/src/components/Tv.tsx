'use client';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { PRAYERS, formatCountdown, formatTime, getPrayerStatus, getScheduleForInstant, type PrayerName, type PrayerSettings } from '@noor/prayer-engine';
import { close, getState, play, skip, subscribe, toggle, tune, type AudioState, type Track } from '@/lib/audio-store';
import { SURAHS } from '@/lib/quran';
import { TV_FLAG, useRemote } from '@/lib/tv-remote';

/** نور لأمي on a TV: built for a remote (arrows, OK, Back) and for listening — nobody reads long text on a TV.
 *  One screen: the clock and next prayer on top, then rows of large cards (radio stations, reciters, the Haramain live
 *  streams, the full-screen prayer board). Whatever is playing shows in a bar at the bottom, with «إطفاء الشاشة» (a black
 *  screen while the sound goes on; any button lights it again) and a sleep timer that stops the sound and lets the TV
 *  sleep, for someone listening in bed. */
type City = { id: string; ar: string; lat: number; lng: number; tz: string; method: string };
type Station = { slug: string; title_ar: string; about_ar: string; category: string; live: boolean; kind: string; status: string; now?: { title?: string; by?: string } | null };
type Reciter = { id: string; name: string; versions: { id: string; label: string; src: string; server?: string; hafs: boolean; list?: number[] }[] };
type Saved = { label: string; s: PrayerSettings; src?: string; cid?: string };
const KEY = 'noor.prayer.v1';
const AR = (x: string) => x.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const NAMES: Record<PrayerName, string> = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
const SERVER: AudioState = getState();
const pad = (n: number) => String(n).padStart(3, '0');
/** Sleep-timer steps, in minutes; the button cycles through them and back to off. */
const SLEEP = [15, 30, 60, 90];
const mins = (n: number) => (n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n <= 10 ? `${AR(String(n))} دقائق` : `${AR(String(n))} دقيقة`);

export default function Tv({ cities }: { cities: City[] }) {
  const audio = useSyncExternalStore(subscribe, getState, () => SERVER);
  const [now, setNow] = useState<Date | null>(null); const [saved, setSaved] = useState<Saved | null>(null);
  const [stations, setStations] = useState<Station[] | null>(null); const [reciters, setReciters] = useState<Reciter[] | null>(null);
  const [panel, setPanel] = useState<'city' | 'surahs' | null>(null); const [pick, setPick] = useState<Reciter | null>(null); const [err, setErr] = useState('');
  const first = useRef(false); const from = useRef<HTMLElement | null>(null);
  const [dark, setDark] = useState(false); const [sleepAt, setSleepAt] = useState<number | null>(null);
  const lock = useRef<{ release?: () => void } | null>(null);
  const fromCity = (c: City): Saved => ({ label: c.ar, cid: c.id, src: 'city', s: { latitude: c.lat, longitude: c.lng, timezone: c.tz, method: c.method as PrayerSettings['method'] } });
  useEffect(() => {
    setNow(new Date()); const t = setInterval(() => setNow(new Date()), 1000);
    try { const raw = localStorage.getItem(KEY); if (raw) setSaved(JSON.parse(raw) as Saved); else { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; const c = cities.find((x) => x.tz === tz) ?? cities[0]; const v = { ...fromCity(c), src: 'auto' }; localStorage.setItem(KEY, JSON.stringify(v)); setSaved(v); setPanel('city'); } } catch { setSaved(fromCity(cities[0])); }
    fetch('/api/radio').then((r) => r.json()).then((j) => setStations((j.stations as Station[]).filter((s) => s.live && s.kind !== 'external' && s.status === 'active'))).catch(() => { setStations([]); setErr('تعذّر تحميل المحطات. تحقّق من اتصال التليفزيون بالإنترنت.'); });
    fetch('/api/v1/quran-reciters').then((r) => r.json()).then((j) => setReciters((j.reciters as Reciter[]).filter((r) => r.versions.some((v) => v.src === 'mq' && v.hafs && !v.list)).slice(0, 18))).catch(() => setReciters([]));
    (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => void }> } }).wakeLock?.request('screen').then((l) => { lock.current = l; }).catch(() => undefined);
    return () => { clearInterval(t); lock.current?.release?.(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Focus the first card once something is on screen, so the remote works without a first click.
  useEffect(() => { if (!first.current && stations && !panel) { const el = document.querySelector<HTMLElement>('[data-f]'); if (el) { el.focus(); first.current = true; } } }, [stations, panel]);
  useEffect(() => { if (panel) setTimeout(() => document.querySelector<HTMLElement>('.tv-panel [data-f]')?.focus(), 30); }, [panel]);
  const refocus = () => setTimeout(() => (from.current && document.contains(from.current) ? from.current : document.querySelector<HTMLElement>('[data-f]'))?.focus(), 40);
  const openPanel = (k: 'city' | 'surahs') => { from.current = document.activeElement as HTMLElement | null; setPanel(k); };
  const back = useCallback(() => { if (panel) { setPanel(null); refocus(); return true; } return false; }, [panel]);
  useRemote(back, '[data-f]', '.tv-panel');
  // Dark screen: the first button (or touch) only lights it again; it reaches nothing else, so a half-asleep press
  // never changes what is playing. Volume and media keys keep working (the TV handles them).
  useEffect(() => {
    if (!dark) return;
    const wake = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); setDark(false); refocus(); };
    const eat = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
    window.addEventListener('keydown', wake, true); window.addEventListener('pointerdown', wake, true); window.addEventListener('click', eat, true);
    return () => { window.removeEventListener('keydown', wake, true); window.removeEventListener('pointerdown', wake, true); window.removeEventListener('click', eat, true); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark]);
  // Sleep timer: at the end the sound stops and the screen is no longer kept awake, so the TV can sleep on its own.
  useEffect(() => {
    if (sleepAt === null) return;
    const t = setTimeout(() => { close(); setSleepAt(null); lock.current?.release?.(); lock.current = null; }, Math.max(0, sleepAt - Date.now()));
    return () => clearTimeout(t);
  }, [sleepAt]);
  const sleepStep = () => {
    const left = sleepAt === null ? 0 : Math.ceil((sleepAt - Date.now()) / 60000);
    const next = SLEEP.find((m) => m > left);
    setSleepAt(next ? Date.now() + next * 60000 : null);
  };
  const sleepLeft = sleepAt !== null && now ? Math.max(1, Math.ceil((sleepAt - now.getTime()) / 60000)) : null;
  // Pages opened from here (the prayer board, the live streams, adhkar) hide the site's header and footer while this flag is set.
  // TV mode lasts for this browser session only: a computer that once opened /tv must not stay in TV mode on every later visit.
  useEffect(() => { try { sessionStorage.setItem(TV_FLAG, '1'); localStorage.removeItem(TV_FLAG); } catch { /* ignore */ } }, []);

  const setCity = (c: City) => { const v = fromCity(c); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } setSaved(v); setPanel(null); refocus(); };
  const playReciter = (r: Reciter, start: number) => {
    const v = r.versions.find((x) => x.src === 'mq' && x.hafs && !x.list); if (!v?.server) return;
    const q: Track[] = SURAHS.map((s) => ({ id: `tv:${v.id}:${s.index}`, src: `${v.server}${pad(s.index)}.mp3`, title: `سورة ${s.name}`, by: r.name, source: 'MP3Quran', page: `/quran/${s.index}` }));
    play(q, start - 1); setPanel(null); refocus();
  };
  // The prayer times are worked out once a minute, not on every tick of the clock (a TV's processor is slow), and a
  // failure there leaves the times out rather than taking the whole screen down.
  const minute = now ? Math.floor(now.getTime() / 60000) : 0;
  const calc = useMemo(() => {
    if (!saved || !now) return null;
    try { return { st: getPrayerStatus(saved.s, now), day: getScheduleForInstant(saved.s, now) }; } catch { return null; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, minute]);
  const st = calc && now ? { ...calc.st, remainingMs: calc.st.next.time.getTime() - now.getTime() } : null; const day = calc?.day ?? null; const tz = saved?.s.timezone;
  const cur = audio.queue[audio.i]; const group = (c: string[]) => (stations ?? []).filter((s) => c.includes(s.category));
  // A plain function, not a component: a component declared here would be a new one each second, and React would
  // rebuild every card on each tick of the clock (slow on a TV, and the remote's focus jumps off the card).
  const row = (title: string, items: Station[]) => items.length ? (
    <section className="tv-row"><h2>{title}</h2><div className="tv-cards">{items.map((s) => { const on = audio.radio?.slug === s.slug; return (
      <button key={s.slug} type="button" data-f className={`tv-card${on ? ' on' : ''}`} onClick={() => { if (on) toggle(); else void tune(s.slug, undefined, true); }}>
        <strong>{s.title_ar.replace(/^القرآن الكريم — /, '')}</strong><small>{on ? (audio.playing ? 'يعمل الآن — اضغط للإيقاف المؤقت' : 'متوقف — اضغط للتشغيل') : (s.now?.title ?? s.about_ar)}</small></button>); })}</div></section>) : null;
  return (
    <div className="tv">
      <header className="tv-top">
        <div className="tv-brand"><span className="tv-name">نور لأمي</span><span className="tv-tag">نورٌ لا ينطفئ، وأثرٌ لا ينقطع</span></div>
        <div className="tv-clock" dir="ltr">{now && tz ? AR(formatTime(now, tz)) : ''}</div>
        <button type="button" data-f className="tv-next" onClick={() => openPanel('city')} aria-label="غيّر المدينة">
          {st ? <><span>الصلاة القادمة <strong>{NAMES[st.next.name]}</strong></span><bdo dir="ltr">{AR(formatCountdown(st.remainingMs))}</bdo></> : <span>…</span>}
          <small>{saved?.label ?? ''} · غيّر المدينة</small></button>
      </header>
      {day && tz && <ul className="tv-times">{PRAYERS.map((p) => <li key={p} className={st && p === st.next.name ? 'next' : ''}><span>{NAMES[p]}</span><bdo dir="ltr">{AR(formatTime(day.times[p], tz))}</bdo></li>)}</ul>}
      {err && <p className="tv-err" role="alert">{err}</p>}
      <main className="tv-main">
        <section className="tv-row"><h2>ابدأ</h2><div className="tv-cards">
          <a data-f className="tv-card big" href="/display"><strong>شاشة المواقيت</strong><small>الساعة ومواقيت اليوم بملء الشاشة</small></a>
          <a data-f className="tv-card big" href="/live"><strong>بث الحرمين</strong><small>المسجد الحرام والمسجد النبوي مباشرة</small></a>
          <a data-f className="tv-card big" href="/sakina?adhkar=morning"><strong>أذكار الصباح</strong><small>تشغيل متواصل</small></a>
          <a data-f className="tv-card big" href="/sakina?adhkar=evening"><strong>أذكار المساء</strong><small>تشغيل متواصل</small></a>
        </div></section>
        {stations === null ? <p className="tv-wait" aria-busy="true">جارٍ التحميل…</p> : <>
          {row('الإذاعة — قرآن متواصل', group(['main', 'quran']))}
          <section className="tv-row"><h2>القرّاء — المصحف كاملًا</h2><div className="tv-cards">{(reciters ?? []).map((r) => (
            <button key={r.id} type="button" data-f className="tv-card" onClick={() => { setPick(r); openPanel('surahs'); }}><strong>{r.name}</strong><small>اختر السورة التي يبدأ منها</small></button>))}</div></section>
          {row('إذاعات القرّاء', group(['reciter']))}
          {row('الأذكار والأدعية', group(['adhkar']))}
          {row('دروس', group(['learning']))}
          {row('دروس بلغات أخرى', group(['language']))}
        </>}
        <p className="tv-hint">الأسهم للتنقل · OK للتشغيل · رجوع للإغلاق · <button type="button" data-f className="tv-link" onClick={() => { try { sessionStorage.removeItem(TV_FLAG); localStorage.removeItem(TV_FLAG); } catch { /* ignore */ } location.href = '/'; }}>الخروج إلى الموقع الكامل</button></p>
      </main>
      {cur && <footer className="tv-now"><div><strong>{cur.title}</strong><small>{cur.by}</small></div>
        {audio.queue.length > 1 && <><button type="button" data-f className="tv-btn ghost" disabled={audio.i === 0} onClick={() => skip(-1)}>السورة السابقة</button><button type="button" data-f className="tv-btn ghost" disabled={audio.i >= audio.queue.length - 1} onClick={() => skip(1)}>السورة التالية</button></>}
        <button type="button" data-f className="tv-btn" onClick={() => toggle()}>{audio.loading ? '…' : audio.playing ? 'إيقاف مؤقت' : 'تشغيل'}</button>
        <button type="button" data-f className="tv-btn ghost" onClick={() => close()}>إنهاء</button>
        <button type="button" data-f className="tv-btn ghost" onClick={sleepStep} aria-label="مؤقت النوم: يوقف الصوت بعد مدة">{sleepLeft ? `يتوقف بعد ${mins(sleepLeft)}` : 'مؤقت النوم'}</button>
        <button type="button" data-f className="tv-btn" onClick={() => { from.current = document.activeElement as HTMLElement | null; setDark(true); }}>إطفاء الشاشة</button></footer>}
      {dark && <div className="tv-dim" role="dialog" aria-label="الشاشة مطفأة — اضغط أي زر"><p style={{ ['--spot' as string]: String((now?.getMinutes() ?? 0) % 4) }}>اضغط أي زر لإضاءة الشاشة{sleepLeft ? ` · يتوقف بعد ${mins(sleepLeft)}` : ''}</p></div>}
      {panel === 'city' && <div className="tv-panel" role="dialog" aria-modal="true" aria-label="اختر المدينة"><h2>اختر مدينتك لمواقيت الصلاة</h2>
        <div className="tv-grid">{cities.map((c) => <button key={c.id} type="button" data-f className={`tv-chip${saved?.cid === c.id ? ' on' : ''}`} onClick={() => setCity(c)}>{c.ar}</button>)}</div>
        <p className="tv-hint">المواقيت تُحسب على هذا الجهاز. لمدينة غير مذكورة: اضبطها من صفحة المواقيت في الموقع الكامل.</p></div>}
      {panel === 'surahs' && pick && <div className="tv-panel" role="dialog" aria-modal="true" aria-label={`سور بصوت ${pick.name}`}><h2>{pick.name} — ابدأ من سورة</h2>
        <div className="tv-grid">{SURAHS.map((s) => <button key={s.index} type="button" data-f className="tv-chip" onClick={() => playReciter(pick, s.index)}>{AR(String(s.index))}. {s.name}</button>)}</div></div>}
    </div>
  );
}
