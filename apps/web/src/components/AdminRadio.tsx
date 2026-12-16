'use client';
import { useCallback, useEffect, useState } from 'react';
type St = { id: number; slug: string; title_ar: string; title_en: string; about_ar: string; category: string; lang: string; kind: string; external_url: string; sources: string[]; play_order: string; tz: string; status: string; rights_status: string; rights_note: string; sort: number; featured: boolean };
type Bl = { id: number; station_id: number; title_ar: string; days: number[]; start_min: number; end_min: number; sources: string[]; play_order: string; active: boolean };
type Ri = { key: string; source: string; owner: string; url: string; license: string; license_url: string; verified_on: string; status: string; embed: boolean; live: boolean; continuous: boolean; rehost: boolean; download: boolean; modify: boolean; apps: boolean; ads: boolean; attribution: string; restrictions: string };
type D = { stations: St[]; schedule: Bl[]; rights: Ri[]; checks: { total: number; ok: number; off: number; last: string | null; last_ok: string | null; ms: number | null }; broken: { url: string; http: number; fails: number; checked_at: string }[]; listens: { station: string; n: number; w: number }[]; libraries: { key: string; title: string; rights: string; tracks: number; hours: number }[] };
const H = { 'content-type': 'application/json', 'x-noor-admin': '1' };
const N = (n: number) => (n ?? 0).toLocaleString('ar-EG');
const CAT: Record<string, string> = { main: 'رئيسية', quran: 'قرآن', reciter: 'قارئ', adhkar: 'أذكار', learning: 'تعليم', language: 'لغات', official: 'رسمية' };
const STATUS: Record<string, string> = { active: 'تعمل', paused: 'موقوفة', pending_permission: 'بانتظار إذن', rejected: 'مرفوضة' };
const RIGHTS: Record<string, string> = { verified: 'Verified — موثّق', open: 'Open — رخصة مفتوحة', embed_only: 'Embed Only — تضمين فقط', link_only: 'Link Only — رابط فقط', pending: 'Pending — بانتظار', restricted: 'Restricted — مقيّد', rejected: 'Rejected — مرفوض' };
const ORDER: Record<string, string> = { sequence: 'بالترتيب', shuffle: 'عشوائي ثابت', interleave: 'تبادل بين المصادر', reverse: 'عكسي' };
const FLAGS: [keyof Ri, string][] = [['embed', 'تضمين'], ['live', 'بث مباشر'], ['continuous', 'بث مستمر'], ['rehost', 'استضافة'], ['download', 'تنزيل'], ['modify', 'تعديل'], ['apps', 'تطبيقات'], ['ads', 'إعلانات']];
const DAYS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const mins = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
/** إذاعة نور لأمي: stations, daily/weekly schedule, rights register, link monitoring and anonymous listening counts. */
export default function AdminRadio() {
  const [d, setD] = useState<D | null>(null); const [msg, setMsg] = useState(''); const [edit, setEdit] = useState<St | null>(null); const [sel, setSel] = useState<number>(0); const [blk, setBlk] = useState<Partial<Bl> | null>(null); const [ri, setRi] = useState<Ri | null>(null);
  const load = useCallback(async () => { const r = await fetch('/api/admin/radio', { cache: 'no-store' }); if (r.ok) setD(await r.json()); else setMsg('تعذّر التحميل.'); }, []);
  useEffect(() => { void load(); }, [load]);
  const post = async (body: object, ok = 'تم الحفظ.') => { setMsg('…'); const r = await fetch('/api/admin/radio', { method: 'POST', headers: H, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); setMsg(r.ok ? (j.checked ? `فُحص ${N(j.checked)} ملفًا: ${N(j.ok)} سليم.` : ok) : j.error || 'تعذّر الحفظ.'); if (r.ok) void load(); return r.ok; };
  if (!d) return <p className="note">{msg || 'جارٍ التحميل…'}</p>;
  const listens = new Map(d.listens.map((l) => [l.station, l]));
  const station = d.stations.find((s) => s.id === sel);
  const total = d.listens.reduce((a, l) => a + l.n, 0);
  return (
    <>
      <ul className="adm-kpis small">
        <li><span>المحطات العاملة</span><b>{N(d.stations.filter((s) => s.status === 'active').length)}</b></li>
        <li><span>بانتظار إذن</span><b>{N(d.stations.filter((s) => s.status === 'pending_permission').length)}</b></li>
        <li><span>مكتبات التسجيلات</span><b>{N(d.libraries.length)}</b></li>
        <li><span>ساعات قابلة للبث</span><b>{N(Math.round(d.libraries.filter((l) => d.rights.some((r) => r.key === l.rights && r.continuous && ['verified', 'open'].includes(r.status))).reduce((a, l) => a + l.hours, 0)))}</b></li>
        <li><span>مرات الاستماع (٣٠ يومًا)</span><b>{N(total)}</b></li>
        <li><span>روابط معطلة (أُوقفت)</span><b>{N(d.checks.off)}</b></li>
      </ul>
      {msg && <p className="note" role="status">{msg}</p>}

      <section className="adm-card"><h3>المحطات</h3>
        <div className="adm-table-wrap"><table className="adm-table"><thead><tr><th>المحطة</th><th>التصنيف</th><th>الحالة</th><th>الحقوق</th><th>الترتيب</th><th>الاستماع</th><th /></tr></thead><tbody>
          {d.stations.map((s, i) => (
            <tr key={s.id}><td><strong>{s.title_ar}</strong><br /><small dir="ltr">/radio/{s.slug}</small></td><td>{CAT[s.category]}</td>
              <td><select value={s.status} onChange={(e) => void post({ action: 'status', id: s.id, status: e.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
              <td><span className={`adm-pill ${['verified', 'open'].includes(s.rights_status) ? 's-active' : 's-frozen'}`}>{RIGHTS[s.rights_status]?.split(' — ')[1] ?? s.rights_status}</span></td><td><small>{s.kind === 'external' ? 'رابط رسمي' : ORDER[s.play_order]}</small></td>
              <td><small>٧ أيام: <b>{N(listens.get(s.slug)?.w ?? 0)}</b><br />٣٠ يومًا: <b>{N(listens.get(s.slug)?.n ?? 0)}</b></small></td>
              <td className="adm-actions">
                <button type="button" disabled={i === 0} onClick={() => { const ids = d.stations.map((x) => x.id); [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; void post({ action: 'sort', ids }); }} aria-label="أعلى" title="أعلى">↑</button>
                <button type="button" disabled={i === d.stations.length - 1} onClick={() => { const ids = d.stations.map((x) => x.id); [ids[i + 1], ids[i]] = [ids[i], ids[i + 1]]; void post({ action: 'sort', ids }); }} aria-label="أسفل" title="أسفل">↓</button>
                <button type="button" onClick={() => setEdit({ ...s })}>تعديل</button>
                <button type="button" onClick={() => setSel(s.id === sel ? 0 : s.id)}>{s.id === sel ? 'إخفاء الجدول' : 'الجدول'}</button></td></tr>))}
        </tbody></table></div>
        <button type="button" className="btn ghost" onClick={() => setEdit({ id: 0, slug: '', title_ar: '', title_en: '', about_ar: '', category: 'quran', lang: 'ar', kind: 'virtual', external_url: '', sources: [], play_order: 'sequence', tz: 'Asia/Riyadh', status: 'paused', rights_status: 'verified', rights_note: '', sort: 900, featured: false })}>+ محطة جديدة</button>
      </section>

      {edit && <section className="adm-card"><h3>{edit.id ? `تعديل: ${edit.title_ar}` : 'محطة جديدة'}</h3>
        <form className="adm-form" onSubmit={async (e) => { e.preventDefault(); if (await post({ action: 'station', ...edit })) setEdit(null); }}>
          <label>الاسم <input required value={edit.title_ar} onChange={(e) => setEdit({ ...edit, title_ar: e.target.value })} /></label>
          <label>الاسم بالإنجليزية <input value={edit.title_en} onChange={(e) => setEdit({ ...edit, title_en: e.target.value })} dir="ltr" /></label>
          <label>الرابط المختصر <input required pattern="[a-z0-9-]{2,40}" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} dir="ltr" /></label>
          <label>الوصف <textarea value={edit.about_ar} onChange={(e) => setEdit({ ...edit, about_ar: e.target.value })} rows={2} /></label>
          <label>التصنيف <select value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>{Object.entries(CAT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>ترتيب التشغيل <select value={edit.play_order} onChange={(e) => setEdit({ ...edit, play_order: e.target.value })}>{Object.entries(ORDER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>المنطقة الزمنية <select value={edit.tz} onChange={(e) => setEdit({ ...edit, tz: e.target.value })}>{['Asia/Riyadh', 'Africa/Cairo', 'Europe/Istanbul', 'Asia/Jakarta', 'Asia/Karachi', 'Europe/London'].map((z) => <option key={z}>{z}</option>)}</select></label>
          <label>الحالة <select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>حالة الحقوق <select value={edit.rights_status} onChange={(e) => setEdit({ ...edit, rights_status: e.target.value })}>{Object.entries(RIGHTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>رابط المنصة الرسمية (للمحطات الخارجية فقط) <input value={edit.external_url} onChange={(e) => setEdit({ ...edit, external_url: e.target.value })} dir="ltr" placeholder="https://…" /></label>
          <SourcesField value={edit.sources} libs={d.libraries} onChange={(sources) => setEdit({ ...edit, sources })} />
          <label>ملاحظة الحقوق <textarea value={edit.rights_note} onChange={(e) => setEdit({ ...edit, rights_note: e.target.value })} rows={2} /></label>
          <label className="adm-check"><input type="checkbox" checked={edit.featured} onChange={(e) => setEdit({ ...edit, featured: e.target.checked })} /> مميّزة</label>
          <div className="row"><button className="btn" type="submit">حفظ</button><button className="btn ghost" type="button" onClick={() => setEdit(null)}>إلغاء</button></div>
        </form></section>}

      {station && <section className="adm-card"><h3>جدول «{station.title_ar}» <small>({station.tz})</small></h3>
        <p className="note">خارج الفترات المجدولة تبث المحطة مصادرها المعتادة. الفترة التي يتجاوز وقتها منتصف الليل لا تُقبل؛ قسّمها فترتين.</p>
        <table className="adm-table"><tbody>{d.schedule.filter((b) => b.station_id === station.id).map((b) => (
          <tr key={b.id} className={b.active ? '' : 'muted'}><td dir="ltr">{hm(b.start_min)}–{hm(b.end_min)}</td><td><strong>{b.title_ar}</strong><br /><small dir="ltr">{b.sources.join(' ')}</small></td><td>{b.days.length === 7 ? 'يوميًا' : b.days.map((x) => DAYS[x]).join(' ')}</td>
            <td className="adm-actions"><button type="button" onClick={() => setBlk({ ...b })}>تعديل</button><button type="button" onClick={() => confirm('حذف هذه الفترة من الجدول؟') && void post({ action: 'block-delete', id: b.id })}>حذف</button></td></tr>))}</tbody></table>
        <button type="button" className="btn ghost" onClick={() => setBlk({ station_id: station.id, title_ar: '', days: [0, 1, 2, 3, 4, 5, 6], start_min: 1200, end_min: 1260, sources: [], play_order: 'sequence', active: true })}>+ فترة</button>
        {blk && <form className="adm-form" onSubmit={async (e) => { e.preventDefault(); if (await post({ action: 'block', ...blk })) setBlk(null); }}>
          <label>اسم البرنامج <input required value={blk.title_ar} onChange={(e) => setBlk({ ...blk, title_ar: e.target.value })} /></label>
          <label>من <input type="time" value={hm(blk.start_min ?? 0)} onChange={(e) => setBlk({ ...blk, start_min: mins(e.target.value) })} /></label>
          <label>إلى <input type="time" value={hm(blk.end_min ?? 0)} onChange={(e) => setBlk({ ...blk, end_min: mins(e.target.value) || 1440 })} /></label>
          <fieldset><legend>الأيام</legend>{['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((n, i) => <label key={i} className="adm-check"><input type="checkbox" checked={blk.days?.includes(i)} onChange={(e) => setBlk({ ...blk, days: e.target.checked ? [...(blk.days ?? []), i].sort() : (blk.days ?? []).filter((x) => x !== i) })} /> {n}</label>)}</fieldset>
          <label>الترتيب <select value={blk.play_order} onChange={(e) => setBlk({ ...blk, play_order: e.target.value })}>{Object.entries(ORDER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <SourcesField value={blk.sources ?? []} libs={d.libraries} onChange={(sources) => setBlk({ ...blk, sources })} />
          <label className="adm-check"><input type="checkbox" checked={blk.active !== false} onChange={(e) => setBlk({ ...blk, active: e.target.checked })} /> مفعّلة</label>
          <div className="row"><button className="btn" type="submit">حفظ الفترة</button><button className="btn ghost" type="button" onClick={() => setBlk(null)}>إلغاء</button></div>
        </form>}
      </section>}

      <section className="adm-card"><h3>سجل حقوق التسجيلات</h3>
        <p className="note">لا تبث أي محطة إلا من مصدر حالته Verified أو Open ومعه إذن «بث مستمر». تغيير الحالة هنا يسري على كل المحطات خلال نصف دقيقة.</p>
        <div className="adm-table-wrap"><table className="adm-table"><thead><tr><th>المصدر</th><th>المالك</th><th>الرخصة</th><th>الحالة</th><th>الأذونات</th><th>آخر تحقق</th><th /></tr></thead><tbody>
          {d.rights.map((r) => <tr key={r.key}><td><a href={r.url} target="_blank" rel="noopener noreferrer">{r.source}</a></td><td>{r.owner}</td><td><small>{r.license}</small></td><td>{RIGHTS[r.status]}</td>
            <td><small>{FLAGS.filter(([k]) => r[k]).map(([, v]) => v).join('، ') || '—'}</small></td><td dir="ltr"><small>{String(r.verified_on).slice(0, 10)}</small></td><td><button type="button" onClick={() => setRi({ ...r })}>تعديل</button></td></tr>)}
        </tbody></table></div>
        {ri && <form className="adm-form" onSubmit={async (e) => { e.preventDefault(); if (await post({ action: 'rights', ...ri })) setRi(null); }}>
          <h4>{ri.source}</h4>
          <label>الحالة <select value={ri.status} onChange={(e) => setRi({ ...ri, status: e.target.value })}>{Object.entries(RIGHTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>الرخصة / الإذن <input value={ri.license} onChange={(e) => setRi({ ...ri, license: e.target.value })} /></label>
          <label>رابط الإذن <input value={ri.license_url} onChange={(e) => setRi({ ...ri, license_url: e.target.value })} dir="ltr" /></label>
          <fieldset><legend>المسموح</legend>{FLAGS.map(([k, v]) => <label key={k} className="adm-check"><input type="checkbox" checked={!!ri[k]} onChange={(e) => setRi({ ...ri, [k]: e.target.checked })} /> {v}</label>)}</fieldset>
          <label>نسبة العمل <input value={ri.attribution} onChange={(e) => setRi({ ...ri, attribution: e.target.value })} /></label>
          <label>القيود <textarea value={ri.restrictions} onChange={(e) => setRi({ ...ri, restrictions: e.target.value })} rows={2} /></label>
          <div className="row"><button className="btn" type="submit">حفظ</button><button className="btn ghost" type="button" onClick={() => setRi(null)}>إلغاء</button></div>
        </form>}
      </section>

      <section className="adm-card"><h3>مراقبة الروابط</h3>
        <p>فُحص {N(d.checks.total)} ملفًا؛ السليم {N(d.checks.ok)}{d.checks.ms ? ` (متوسط الاستجابة ${N(d.checks.ms)} ملّي ث)` : ''}. الملف الذي يفشل ٣ مرات متتالية يُستبعد من البث تلقائيًا ويعود عند نجاحه. آخر فحص: <span dir="ltr">{d.checks.last ? new Date(d.checks.last).toLocaleString('ar-EG') : '—'}</span></p>
        <button type="button" className="btn ghost" onClick={() => void post({ action: 'check' })}>افحص ٤٠ ملفًا الآن</button>
        {d.broken.length > 0 && <ul className="adm-list">{d.broken.map((b) => <li key={b.url}><small dir="ltr">{b.url}</small> — HTTP {b.http || '—'} · {N(b.fails)} مرات</li>)}</ul>}
      </section>

      <section className="adm-card"><h3>مكتبات التسجيلات</h3>
        <details><summary>{N(d.libraries.length)} مكتبة</summary><table className="adm-table"><tbody>{d.libraries.map((l) => <tr key={l.key}><td dir="ltr"><small>{l.key}</small></td><td>{l.title}</td><td>{l.rights}</td><td>{N(l.tracks)} ملف</td><td>{N(l.hours)} ساعة</td></tr>)}</tbody></table></details>
      </section>
    </>
  );
}
function SourcesField({ value, libs, onChange }: { value: string[]; libs: D['libraries']; onChange: (v: string[]) => void }) {
  return (
    <label>المصادر (مفتاح في كل سطر: mushaf:رقم[#سورة]، hisn:رقم أو hisn:*، lessons:ar:*، series:اسم، umrah، qunut)
      <textarea dir="ltr" rows={4} value={value.join('\n')} onChange={(e) => onChange(e.target.value.split(/\s+/).filter(Boolean))} />
      <small>{value.filter((v) => !v.includes('*') && !libs.some((l) => l.key === v.split('#')[0])).map((v) => `«${v}» غير موجود`).join('، ')}</small>
    </label>
  );
}
