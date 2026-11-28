'use client';
import { useCallback, useEffect, useState } from 'react';
type Row = { id: number; slug: string; display_name: string; dedication: string; dua_text: string; status: string; report_count: number; created_at: string; reasons: string[] };
type Data = { rows: Row[]; counts: Record<string, number>; openReports: number };
const H = { 'content-type': 'application/json', 'x-noor-admin': '1' };
const STATUS: Record<string, string> = { active: 'نشطة', frozen: 'موقوفة', removed: 'محذوفة' };
const N = (n: number) => n.toLocaleString('ar-EG');
/** Athar pages that were frozen or reported: read, then republish, dismiss the reports, or remove. */
export default function AdminAthar({ onChange }: { onChange?: () => void }) {
  const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(0);
  const load = useCallback(async () => { const r = await fetch('/api/admin/athar', { cache: 'no-store' }); if (r.ok) setD(await r.json()); else setErr('تعذّر التحميل.'); }, []);
  useEffect(() => { void load(); }, [load]);
  const act = async (id: number, action: 'approve' | 'remove' | 'dismiss') => {
    if (action === 'remove' && !confirm('حذف الصفحة نهائيًا ومسح نصها؟ لا يمكن التراجع.')) return;
    setBusy(id); const r = await fetch('/api/admin/athar', { method: 'POST', headers: H, body: JSON.stringify({ id, action }) }); setBusy(0);
    if (!r.ok) setErr('تعذّر تنفيذ الإجراء.'); void load(); onChange?.();
  };
  if (!d) return <p className="note">{err || 'جارٍ التحميل…'}</p>;
  return (
    <>
      <ul className="adm-kpis small">
        <li><span>نشطة</span><b>{N(d.counts.active ?? 0)}</b></li><li><span>موقوفة</span><b>{N(d.counts.frozen ?? 0)}</b></li>
        <li><span>محذوفة</span><b>{N(d.counts.removed ?? 0)}</b></li><li><span>بلاغات مفتوحة</span><b>{N(d.openReports)}</b></li>
      </ul>
      {err && <p className="note" role="alert">{err}</p>}
      {!d.rows.length ? <section className="adm-card"><p className="adm-empty">✓ لا صفحات تحتاج قرارًا.</p></section> : d.rows.map((r) => (
        <section key={r.id} className="adm-card adm-item">
          <div className="adm-item-head"><h3>{r.display_name}</h3><span className={`adm-pill s-${r.status}`}>{STATUS[r.status] ?? r.status}</span>
            <small>{r.report_count ? `${N(r.report_count)} بلاغ · ` : ''}{r.created_at.slice(0, 10)}</small>{r.status !== 'removed' && <a href={`/athar/${r.slug}`} target="_blank" rel="noopener">فتح ↗</a>}</div>
          {r.dedication && <p style={{ whiteSpace: 'pre-line' }}>{r.dedication}</p>}
          {r.dua_text && <p style={{ whiteSpace: 'pre-line' }}>{r.dua_text}</p>}
          {r.reasons.length > 0 && <div className="adm-reasons"><b>أسباب البلاغات</b><ul>{r.reasons.map((x, i) => <li key={i} style={{ whiteSpace: 'pre-line' }}>{x}</li>)}</ul></div>}
          <div className="row">
            <button type="button" className="btn small" disabled={busy === r.id} onClick={() => act(r.id, 'approve')}>سليمة: أعِد نشرها</button>
            <button type="button" className="btn ghost small" disabled={busy === r.id} onClick={() => act(r.id, 'dismiss')}>تجاهل البلاغات</button>
            <button type="button" className="btn ghost small adm-danger" disabled={busy === r.id} onClick={() => act(r.id, 'remove')}>احذفها</button>
          </div>
        </section>))}
    </>
  );
}
