'use client';
import { useEffect, useState } from 'react';
const H = { 'content-type': 'application/json', 'x-noor-admin': '1' };
type R = { key: string; title: string; author: string; owner: string; source_url: string; contact: string; permissions: string[]; requested_on: string | null; status: string; approval: string; publish_status: string; notes: string; items: unknown[] };
const ST: Record<string, string> = { not_requested: 'لم يُطلب', requested: 'طُلب — بانتظار الرد', approved: 'موافَق', partial: 'موافقة جزئية', refused: 'مرفوض' };
const PB: Record<string, string> = { held: 'محجوز (غير منشور)', link_only: 'روابط لموقعهم فقط', embed_only: 'تضمين رسمي فقط', stream: 'بث من خوادمهم (بعد الموافقة)', published: 'منشور على خوادمنا' };
const PM: Record<string, string> = { direct: 'تشغيل مباشر', background: 'تشغيل في الخلفية', rehost: 'استضافة عندنا', offline: 'تنزيل ودون إنترنت', athar: 'في صفحات الأثر', text: 'نشر النص' };
/** Content waiting for permission: request date, reply, approval document, publish status. Publishing needs a recorded approval. */
export default function AdminRights() {
  const [list, setList] = useState<R[] | null>(null); const [msg, setMsg] = useState(''); const [f, setF] = useState('all');
  const load = async () => setList((await (await fetch('/api/admin/rights', { cache: 'no-store' })).json()).rights);
  useEffect(() => { void load(); }, []);
  const save = async (key: string, patch: Partial<R>) => { const r = await fetch('/api/admin/rights', { method: 'POST', headers: H, body: JSON.stringify({ key, ...patch }) }); const j = await r.json(); setMsg(r.ok ? 'حُفظ.' : j.error); void load(); };
  if (!list) return <p className="note">…</p>;
  const count = (k: string) => list.filter((r) => r.status === k).length;
  const shown = list.filter((r) => f === 'all' || r.status === f);
  const tone = (st: string) => (st === 'approved' ? 's-active' : st === 'refused' ? 's-removed' : st === 'requested' || st === 'partial' ? 's-frozen' : 'v-link');
  return (
    <>
    <ul className="adm-kpis small">
      <li><span>كل المصادر</span><b>{list.length.toLocaleString('ar-EG')}</b></li><li><span>موافَق عليها</span><b>{(count('approved') + count('partial')).toLocaleString('ar-EG')}</b></li>
      <li><span>بانتظار الرد</span><b>{count('requested').toLocaleString('ar-EG')}</b></li><li><span>لم يُطلب بعد</span><b>{count('not_requested').toLocaleString('ar-EG')}</b></li><li><span>مرفوضة</span><b>{count('refused').toLocaleString('ar-EG')}</b></li>
    </ul>
    <section className="card"><h2 style={{ marginTop: 0 }}>الأذونات</h2>
      <p className="note">لا يُراسَل أحد من هنا تلقائيًا؛ أنت من يرسل الطلب. «منشور» لا يُسمح به قبل تسجيل الموافقة ومستندها.</p>
      <div className="adm-chips" role="group" aria-label="تصفية">{[['all', 'الكل'], ...Object.entries(ST)].map(([k, v]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}>{v}</button>)}</div>
      {msg && <p className="note" role="status">{msg}</p>}
      {shown.length === 0 && <p className="adm-none">لا مصادر بهذه الحالة.</p>}
      {shown.map((r) => (
        <details key={r.key} className="adm-fold"><summary><b>{r.title}</b><span className={`adm-pill ${tone(r.status)}`}>{ST[r.status]}</span><span className="adm-pill v-link">{PB[r.publish_status]}</span>{r.items.length > 0 && <small>{r.items.length.toLocaleString('ar-EG')} عنصرًا</small>}</summary>
          <p className="note">{r.author && <>القراء/المؤلف: {r.author}<br /></>}الجهة المالكة: {r.owner}<br />المصدر: <a href={r.source_url} target="_blank" rel="noopener">{r.source_url}</a><br />الإذن المطلوب: {r.permissions.map((p) => PM[p] ?? p).join('، ')}</p>
          <div className="row">
            <label>الحالة <select defaultValue={r.status} onChange={(e) => save(r.key, { status: e.target.value })}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>النشر <select defaultValue={r.publish_status} onChange={(e) => save(r.key, { publish_status: e.target.value, status: r.status })}>{Object.entries(PB).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>تاريخ الطلب <input type="date" defaultValue={r.requested_on ?? ''} onBlur={(e) => e.target.value && save(r.key, { requested_on: e.target.value })} /></label>
          </div>
          <label className="field">التواصل<input defaultValue={r.contact} onBlur={(e) => save(r.key, { contact: e.target.value })} dir="ltr" /></label>
          <label className="field">مستند الموافقة (رابط أو نص الرد)<textarea defaultValue={r.approval} rows={2} onBlur={(e) => save(r.key, { approval: e.target.value })} /></label>
          <label className="field">ملاحظات<textarea defaultValue={r.notes} rows={2} onBlur={(e) => save(r.key, { notes: e.target.value })} /></label>
          {r.items.length > 0 && <details><summary>العناصر ({r.items.length})</summary><pre style={{ whiteSpace: 'pre-wrap', maxHeight: 200, overflow: 'auto', direction: 'ltr', fontSize: 12 }}>{JSON.stringify(r.items.slice(0, 50), null, 1)}</pre></details>}
        </details>
      ))}
    </section>
    </>
  );
}
