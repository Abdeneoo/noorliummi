'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { getState, subscribe, toggle, tune } from '@/lib/audio-store';
export interface RStation { slug: string; title_ar: string; title_en: string; about_ar: string; category: string; lang: string; kind: string; status: string; featured: boolean; external_url: string; live: boolean; programme: string | null; now: { title: string; by: string } | null }
const CATS: [string, string][] = [['main', 'المحطة الرئيسية'], ['quran', 'القرآن الكريم'], ['reciter', 'محطات القرّاء'], ['adhkar', 'الأذكار والأدعية'], ['learning', 'السيرة والتعليم'], ['language', 'بلغات أخرى'], ['official', 'الإذاعات الرسمية']];
const FAV = 'noor.radio.fav'; const REC = 'noor.radio.recent';
const read = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const write = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const SERVER = getState();
export function useRadioPlay() {
  const s = useSyncExternalStore(subscribe, getState, () => SERVER);
  const play = (st: Pick<RStation, 'slug' | 'kind' | 'external_url' | 'status'>) => {
    if (st.status !== 'active' && st.external_url.startsWith('/')) { location.href = st.external_url; return; }
    if (st.kind === 'external' || st.status === 'pending_permission') { const w = window.open(st.external_url, 'noor-radio', 'popup,width=460,height=720'); if (!w) location.href = st.external_url; return; }
    if (s.radio?.slug === st.slug) { toggle(); return; }
    write(REC, [st.slug, ...read(REC).filter((x) => x !== st.slug)].slice(0, 6)); void tune(st.slug, undefined, true);
  };
  return { on: (slug: string) => s.radio?.slug === slug && s.playing, loading: s.loading, current: s.radio?.slug, play };
}
/** إذاعة نور لأمي: our own stations (a shared timeline built from licensed recordings) and the official radios, by link. */
export default function RadioHub({ initial }: { initial: RStation[] }) {
  const [list, setList] = useState(initial); const [q, setQ] = useState(''); const [fav, setFav] = useState<string[]>([]); const [rec, setRec] = useState<string[]>([]);
  const p = useRadioPlay();
  useEffect(() => { setFav(read(FAV)); setRec(read(REC));
    const load = () => fetch('/api/radio').then((r) => r.json()).then((j) => j.stations?.length && setList(j.stations)).catch(() => undefined);
    void load(); const t = setInterval(load, 60_000); return () => clearInterval(t); }, []);
  useEffect(() => { setRec(read(REC)); }, [p.current]);
  const toggleFav = (slug: string) => { const v = fav.includes(slug) ? fav.filter((x) => x !== slug) : [slug, ...fav]; setFav(v); write(FAV, v); };
  const f = q.trim(); const shown = useMemo(() => list.filter((s) => !f || s.title_ar.includes(f) || s.about_ar.includes(f) || s.title_en.toLowerCase().includes(f.toLowerCase()) || (s.now?.title ?? '').includes(f)), [list, f]);
  const card = (s: RStation) => (
    <li key={s.slug} className={`rs-card${s.category === 'main' ? ' main' : ''}${p.current === s.slug ? ' on' : ''}`}>
      <button type="button" className="rs-play" onClick={() => p.play(s)} aria-label={`${p.on(s.slug) ? 'إيقاف' : 'استمع إلى'} ${s.title_ar}`}>{p.on(s.slug) ? '❚❚' : p.current === s.slug && p.loading ? '…' : '▶'}</button>
      <div className="rs-body">
        <Link href={`/radio/${s.slug}`} className="rs-title">{s.title_ar}</Link>
        {s.kind === 'external' ? <small className="rs-state">المشغّل الرسمي — يُفتح في نافذة صغيرة</small>
          : s.live && s.now ? <small className="rs-now"><span className="ad-live"><i />مباشر</span>{s.programme ? `${s.programme}: ` : ''}{s.now.title}{s.now.by ? ` — ${s.now.by}` : ''}</small>
          : s.status === 'pending_permission' ? <small className="rs-state">البث المستمر بانتظار إذن صاحب الحقوق — استمع للحلقات عند الطلب</small>
          : <small className="rs-state">غير متاحة الآن</small>}
      </div>
      <button type="button" className={`rs-fav${fav.includes(s.slug) ? ' on' : ''}`} onClick={() => toggleFav(s.slug)} aria-pressed={fav.includes(s.slug)} aria-label={`المفضلة: ${s.title_ar}`}>{fav.includes(s.slug) ? '★' : '☆'}</button>
    </li>);
  const pick = (slugs: string[]) => slugs.map((x) => list.find((s) => s.slug === x)).filter(Boolean) as RStation[];
  return (
    <div className="radio-hub">
      <input type="search" className="rs-search" placeholder="ابحث عن محطة أو قارئ أو برنامج…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="ابحث في المحطات" />
      {!f && fav.length > 0 && <section><h2>المفضلة</h2><ul className="rs-list">{pick(fav).map(card)}</ul></section>}
      {!f && rec.length > 0 && <section><h2>استمعت إليها مؤخرًا</h2><ul className="rs-list">{pick(rec.filter((x) => !fav.includes(x)).slice(0, 4)).map(card)}</ul></section>}
      {CATS.map(([c, t]) => { const xs = shown.filter((s) => s.category === c); return xs.length ? <section key={c}><h2>{t} <small>({xs.length.toLocaleString('ar-EG')})</small></h2><ul className="rs-list">{xs.map(card)}</ul></section> : null; })}
      {!shown.length && <p className="note">لا توجد محطة بهذا الاسم.</p>}
    </div>
  );
}
