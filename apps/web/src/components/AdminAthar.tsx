'use client';
import { useCallback, useEffect, useState } from 'react';
type Row = { id: number; slug: string; display_name: string; dedication: string; dua_text: string; status: string; report_count: number; created_at: string; reasons: string[] };
type Item = { id: number; slug: string; display_name: string; relation: string; dedication: string; status: string; listed: boolean; featured: boolean; photo_status: string; photo_v: number; report_count: number; created_at: string; updated_at: string; owner: string | null; items: number; dua: number; read: number; tasbeeh: number };
type Data = { rows: Row[]; counts: Record<string, number>; openReports: number; list: { rows: Item[]; total: number; more: boolean } };
type Act = 'approve' | 'remove' | 'dismiss' | 'freeze' | 'feature' | 'unfeature' | 'photo_ok' | 'photo_no';
const H = { 'content-type': 'application/json', 'x-noor-admin': '1' };
const STATUS: Record<string, string> = { active: 'نشطة', frozen: 'موقوفة', removed: 'محذوفة' };
const FILTERS: [string, string][] = [['all', 'الكل'], ['active', 'النشطة'], ['listed', 'في الدليل'], ['unlisted', 'بالرابط فقط'], ['photos', 'صور تنتظر الاعتماد'], ['reported', 'عليها بلاغات'], ['frozen', 'الموقوفة'], ['removed', 'المحذوفة']];
const N = (n: number) => n.toLocaleString('en-US');
const day = (s: string) => new Date(s).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });

/** Athar pages for the owner of the site: what needs a decision first, then every page with its name, link, owner and activity. */
export default function AdminAthar({ onChange, q0 = '' }: { onChange?: () => void; q0?: string }) {
  const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(0);
  const [q, setQ] = useState(q0); const [f, setF] = useState('all'); const [page, setPage] = useState(0); const [copied, setCopied] = useState('');
  const load = useCallback(async (query: string, filter: string, pg: number) => {
    const r = await fetch(`/api/admin/athar?q=${encodeURIComponent(query)}&f=${filter}&page=${pg}`, { cache: 'no-store' });
    if (r.ok) { setD(await r.json()); setErr(''); } else setErr('تعذّر التحميل.');
  }, []);
  useEffect(() => { void load(q0, 'all', 0); }, [load, q0]);
  const again = (query = q, filter = f, pg = page) => { setQ(query); setF(filter); setPage(pg); void load(query, filter, pg); };
  const act = async (id: number, action: Act) => {
    if (action === 'remove' && !confirm('حذف الصفحة نهائيًا ومسح نصها؟ لا يمكن التراجع.')) return;
    setBusy(id); const r = await fetch('/api/admin/athar', { method: 'POST', headers: H, body: JSON.stringify({ id, action }) }); setBusy(0);
    if (!r.ok) setErr('تعذّر تنفيذ الإجراء.'); again(); onChange?.();
  };
  const copy = async (slug: string) => { try { await navigator.clipboard.writeText(`${location.origin}/athar/${slug}`); setCopied(slug); setTimeout(() => setCopied(''), 1600); } catch { /* clipboard not available */ } };
  if (!d) return <p className="note">{err || 'جارٍ التحميل…'}</p>;
  const all = (d.counts.active ?? 0) + (d.counts.frozen ?? 0);
  return (
    <>
      <ul className="ac-kpis">
        <li><span>كل الصفحات</span><b>{N(all)}</b></li><li><span>نشطة</span><b>{N(d.counts.active ?? 0)}</b></li><li><span>موقوفة</span><b>{N(d.counts.frozen ?? 0)}</b></li>
        <li><span>بلاغات مفتوحة</span><b>{N(d.openReports)}</b></li><li><span>محذوفة</span><b>{N(d.counts.removed ?? 0)}</b></li>
      </ul>
      {err && <p className="note" role="alert">{err}</p>}

      {d.rows.length > 0 && <section className="adm-card"><h2>تحتاج قرارك ({N(d.rows.length)})</h2>
        {d.rows.map((r) => (
          <div key={r.id} className="adm-item adm-need">
            <div className="adm-item-head"><h3>{r.display_name}</h3><span className={`adm-pill s-${r.status}`}>{STATUS[r.status] ?? r.status}</span>
              <small>{r.report_count ? `${N(r.report_count)} بلاغ · ` : ''}{day(r.created_at)}</small>{r.status !== 'removed' && <a href={`/athar/${r.slug}`} target="_blank" rel="noopener">فتح ↗</a>}</div>
            {r.dedication && <p style={{ whiteSpace: 'pre-line' }}>{r.dedication}</p>}
            {r.dua_text && <p style={{ whiteSpace: 'pre-line' }}>{r.dua_text}</p>}
            {r.reasons.length > 0 && <div className="adm-reasons"><b>أسباب البلاغات</b><ul>{r.reasons.map((x, i) => <li key={i} style={{ whiteSpace: 'pre-line' }}>{x}</li>)}</ul></div>}
            <div className="row">
              <button type="button" className="btn small" disabled={busy === r.id} onClick={() => act(r.id, 'approve')}>سليمة: أعِد نشرها</button>
              <button type="button" className="btn ghost small" disabled={busy === r.id} onClick={() => act(r.id, 'dismiss')}>تجاهل البلاغات</button>
              <button type="button" className="btn ghost small adm-danger" disabled={busy === r.id} onClick={() => act(r.id, 'remove')}>احذفها</button>
            </div>
          </div>))}
      </section>}

      <section className="adm-card">
        <div className="adm-bar">
          <h2>كل صفحات الأثر <small>({N(d.list.total)})</small></h2>
          <form onSubmit={(e) => { e.preventDefault(); again(q, f, 0); }}><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو كود الرابط" aria-label="ابحث في صفحات الأثر" /><button className="btn small">بحث</button></form>
        </div>
        <div className="adm-chips" role="group" aria-label="تصفية">{FILTERS.map(([k, t]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => again(q, k, 0)}>{t}</button>)}</div>
        <p className="note">«بالرابط فقط» صفحات لم يختر أصحابها ظهورها في الدليل العام؛ تراها هنا أنت وحدك. «★ ميّزها» تثبّت الصفحة أول الدليل وتقترحها في الصفحات الأخرى.</p>
        {!d.list.rows.length ? <p className="adm-none">لا صفحات بهذه التصفية.</p> : (
          <div className="ac-scroll"><table className="ac-table ac-athar">
            <thead><tr><th>الاسم</th><th>الحالة</th><th>الرابط</th><th>صاحبها</th><th className="nm">دعاء</th><th className="nm">قراءة</th><th className="nm">تسبيح</th><th>أُنشئت</th><th>إجراءات</th></tr></thead>
            <tbody>{d.list.rows.map((r) => (
              <tr key={r.id} className={r.photo_status === 'pending' || r.report_count > 0 ? 'hot' : undefined}>
                <td data-l="الاسم"><div className="ac-name">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.photo_status !== 'none' && r.status !== 'removed' && <img src={`/api/athar/${r.slug}/photo?v=${r.photo_v}`} alt="" width={40} height={40} />}
                  <div><b>{r.featured && <span title="مميّزة">★ </span>}{r.display_name}</b>{(r.relation || r.dedication) && <small>{[r.relation, r.dedication].filter(Boolean).join(' · ')}</small>}</div></div>
                  {r.photo_status === 'pending' && <div className="ac-inline"><span className="ac-tag y">صورة تنتظر اعتمادك</span><button type="button" className="ac-btn pri" disabled={busy === r.id} onClick={() => act(r.id, 'photo_ok')}>اعتمد</button><button type="button" className="ac-btn dng" disabled={busy === r.id} onClick={() => act(r.id, 'photo_no')}>ارفض</button></div>}</td>
                <td data-l="الحالة"><span className={`ac-tag ${r.status === 'active' ? 'g' : r.status === 'frozen' ? 'y' : 'r'}`}>{STATUS[r.status] ?? r.status}</span>{r.status !== 'removed' && <span className={`ac-tag ${r.listed ? 'g' : ''}`}>{r.listed ? 'في الدليل' : 'بالرابط فقط'}</span>}{r.report_count > 0 && <span className="ac-tag r">{N(r.report_count)} بلاغ</span>}</td>
                <td data-l="الرابط">{r.status !== 'removed' ? <span className="ac-link"><a href={`/athar/${r.slug}`} target="_blank" rel="noopener" dir="ltr">{r.slug}</a><button type="button" onClick={() => copy(r.slug)}>{copied === r.slug ? '✓' : 'نسخ'}</button></span> : '—'}</td>
                <td data-l="صاحبها" className="ell">{r.owner ? <bdi dir="ltr">{r.owner}</bdi> : <span className="mut">بلا حساب</span>}</td>
                <td data-l="دعاء" className="nm">{N(r.dua)}</td><td data-l="قراءة" className="nm">{N(r.read)}</td><td data-l="تسبيح" className="nm">{N(r.tasbeeh)}</td>
                <td data-l="أُنشئت" className="nm">{day(r.created_at)}</td>
                <td data-l="إجراءات">{r.status !== 'removed' && <div className="ac-acts">
                  {r.status === 'active' ? <button type="button" className="ac-btn" disabled={busy === r.id} onClick={() => act(r.id, 'freeze')}>أوقف</button> : <button type="button" className="ac-btn pri" disabled={busy === r.id} onClick={() => act(r.id, 'approve')}>أعِد النشر</button>}
                  {r.status === 'active' && <button type="button" className="ac-btn" disabled={busy === r.id} onClick={() => act(r.id, r.featured ? 'unfeature' : 'feature')}>{r.featured ? 'ألغِ التمييز' : '★ ميّز'}</button>}
                  <button type="button" className="ac-btn dng" disabled={busy === r.id} onClick={() => act(r.id, 'remove')}>احذف</button></div>}</td>
              </tr>))}</tbody>
          </table></div>)}
        {(page > 0 || d.list.more) && <div className="adm-pager"><button type="button" className="btn ghost small" disabled={page === 0} onClick={() => again(q, f, page - 1)}>‹ الأحدث</button><span>صفحة {N(page + 1)}</span><button type="button" className="btn ghost small" disabled={!d.list.more} onClick={() => again(q, f, page + 1)}>الأقدم ›</button></div>}
      </section>
    </>
  );
}
