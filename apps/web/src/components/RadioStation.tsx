'use client';
import { useEffect, useState } from 'react';
import { useRadioPlay } from './RadioHub';
interface Now { src: string; title: string; by: string; d: number; offset: number }
interface Blk { title_ar: string; days: number[]; start_min: number; end_min: number; tz?: string }
export interface StationNow { slug: string; title_ar: string; about_ar: string; kind: string; status: string; external_url: string; tz: string; rights_status: string; live: boolean; programme?: string | null; upNext?: string | null; now?: Now; next?: Now[]; upcoming?: (Blk & { inMin: number })[]; tracks?: number; hours?: number; schedule: Blk[] }
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const ar = (n: number) => n.toLocaleString('ar-EG');
const inTxt = (m: number) => (m < 60 ? `بعد ${ar(m)} دقيقة` : m < 1440 ? `بعد ${ar(Math.round(m / 60))} ساعة` : `بعد ${ar(Math.round(m / 1440))} يوم`);
const days = (d: number[]) => (d.length === 7 ? 'كل يوم' : d.map((x) => DAYS[x]).join('، '));
const TZ: Record<string, string> = { 'Asia/Riyadh': 'بتوقيت مكة المكرمة', 'Africa/Cairo': 'بتوقيت القاهرة' };
/** One station: what is on now, what follows, and its weekly schedule. Refreshes itself every 30 seconds. */
export default function RadioStation({ initial }: { initial: StationNow }) {
  const [s, setS] = useState(initial); const p = useRadioPlay();
  useEffect(() => { const t = setInterval(() => fetch(`/api/radio/${initial.slug}`).then((r) => r.json()).then((j) => j.slug && setS(j)).catch(() => undefined), 30_000); return () => clearInterval(t); }, [initial.slug]);
  const ext = s.kind === 'external' || s.status === 'pending_permission';
  return (
    <>
      <header className={`rs-hero${p.current === s.slug ? ' on' : ''}`}>
        <p className="eyebrow">{ext ? 'إذاعة رسمية' : 'إذاعة نور لأمي'}</p>
        <h1>{s.title_ar}</h1><p>{s.about_ar}</p>
        <button type="button" className="rs-big" onClick={() => p.play(s)}>{ext && s.external_url.startsWith('/') ? '▶ استمع للحلقات عند الطلب' : ext ? '▶ افتح المشغّل الرسمي' : p.on(s.slug) ? '❚❚ إيقاف' : '▶ استمع الآن'}</button>
        {s.live && s.now && <div className="rs-nowbox"><span className="ad-live"><i />الآن</span><strong>{s.programme ? `${s.programme} — ` : ''}{s.now.title}</strong><small>{s.now.by}</small>{s.upNext && <small>بعد انتهاء هذا التسجيل: {s.upNext}</small>}</div>}
        {!ext && !s.live && <p className="note">هذه المحطة غير متاحة الآن.</p>}
        {ext && s.external_url.startsWith('/') && <p className="note">البث المستمر لهذه المحطة جاهز تقنيًا، ولن يعمل حتى يوافق صاحب التسجيلات على البث المستمر. الحلقات نفسها متاحة عند الطلب.</p>}
        {ext && !s.external_url.startsWith('/') && <p className="note">لا نعيد بث هذه الإذاعة ولا نسجّلها؛ تُفتح من منصتها الرسمية. نطلب إذن تشغيلها داخل الموقع من الجهة المالكة.</p>}
      </header>
      {!!s.next?.length && <section><h2>التالي</h2><ol className="rs-next">{s.next.slice(0, 5).map((t, i) => <li key={i}><strong>{t.title}</strong> <small>{t.by} · {ar(Math.max(1, Math.round(t.d / 60)))} دقيقة</small></li>)}</ol></section>}
      {s.schedule.length > 0 && <section><h2>جدول البرامج <small>({TZ[s.tz] ?? s.tz})</small></h2>
        <table className="rs-sched"><tbody>{s.schedule.map((b, i) => <tr key={i}><td><bdi dir="ltr">{hm(b.start_min)}–{hm(b.end_min)}</bdi></td><td><strong>{b.title_ar}</strong></td><td>{days(b.days)}</td></tr>)}</tbody></table>
        <p className="note">بقية اليوم: البث المعتاد للمحطة.{s.upcoming?.[0] ? ` البرنامج القادم: ${s.upcoming[0].title_ar} ${inTxt(s.upcoming[0].inMin)}.` : ''}</p></section>}
      {!ext && s.tracks ? <p className="note">في المحطة {ar(s.tracks)} تسجيلًا ({ar(s.hours ?? 0)} ساعة) تدور بلا تكرار متقارب.</p> : null}
    </>
  );
}
