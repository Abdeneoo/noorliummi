'use client';
import { useCallback, useEffect, useState } from 'react';
type Row = { id: number; slug: string; display_name: string; dedication: string; dua_text: string; status: string; report_count: number; created_at: string; reasons: string[] };
type Item = { id: number; slug: string; display_name: string; relation: string; dedication: string; status: string; listed: boolean; featured: boolean; photo_status: string; photo_v: number; report_count: number; created_at: string; updated_at: string; owner: string | null; items: number; dua: number; read: number; tasbeeh: number };
type Data = { rows: Row[]; counts: Record<string, number>; openReports: number; list: { rows: Item[]; total: number; more: boolean } };
type Act = 'approve' | 'remove' | 'dismiss' | 'freeze' | 'feature' | 'unfeature' | 'photo_ok' | 'photo_no';
const H = { 'content-type': 'application/json', 'x-noor-admin': '1' };
const STATUS: Record<string, string> = { active: 'نشطة', frozen: 'موقوفة', removed: 'محذوفة' };
const FILTERS: [string, string][] = [['all', 'الكل'], ['active', 'النشطة'], ['listed', 'في الدليل'], ['unlisted', 'بالرابط فقط'], ['photos', 'صور تنتظر الاعتماد'], ['reported', 'عليها بلاغات'], ['frozen', 'الموقوفة'], ['removed', 'المحذوفة']];
const N = (n: number) => n.toLocaleString('ar-EG');
const day = (s: string) => new Date(s).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });

/** Athar pages for the owner of the site: what needs a decision first, then every page with its name, link, owner and activity. */
export default function AdminAthar({ onChange }: { onChange?: () => void }) {
  const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(0);
  const [q, setQ] = useState(''); const [f, setF] = useState('all'); const [page, setPage] = useState(0); const [copied, setCopied] = useState('');
  const load = useCallback(async (query: string, filter: string, pg: number) => {
    const r = await fetch(`/api/admin/athar?q=${encodeURIComponent(query)}&f=${filter}&page=${pg}`, { cache: 'no-store' });
    if (r.ok) { setD(await r.json()); setErr(''); } else setErr('تعذّر التحميل.');
  }, []);
  useEffect(() => { void load('', 'all', 0); }, [load]);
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
      <ul className="adm-kpis small">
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
          <ul className="adm-rows">{d.list.rows.map((r) => (
            <li key={r.id}>
              <div className="adm-row-main">
                <div className="adm-row-title"><b>{r.display_name}</b>{r.relation && <span>{r.relation}</span>}
                  {r.featured && <span className="adm-pill v-star">★ مميّزة</span>}
                  <span className={`adm-pill s-${r.status}`}>{STATUS[r.status] ?? r.status}</span>
                  {r.status !== 'removed' && <span className={`adm-pill ${r.listed ? 'v-listed' : 'v-link'}`}>{r.listed ? 'في الدليل' : 'بالرابط فقط'}</span>}
                  {r.report_count > 0 && <span className="adm-pill s-removed">{N(r.report_count)} بلاغ</span>}</div>
                {r.dedication && <p className="adm-row-text">{r.dedication}</p>}
                {r.photo_status !== 'none' && <div className="adm-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/athar/${r.slug}/photo?v=${r.photo_v}`} alt={`صورة صفحة ${r.display_name}`} width={96} height={96} />
                  {r.photo_status === 'pending' ? <div><b>صورة تنتظر اعتمادك</b><span>لا يراها الزوار قبل الاعتماد.</span>
                    <div className="row" style={{ margin: 0 }}><button type="button" className="btn small" disabled={busy === r.id} onClick={() => act(r.id, 'photo_ok')}>اعتمد الصورة</button><button type="button" className="btn ghost small adm-danger" disabled={busy === r.id} onClick={() => act(r.id, 'photo_no')}>ارفضها واحذفها</button></div></div>
                    : <div><span>الصورة معتمدة وظاهرة للزوار.</span></div>}
                </div>}
                {r.status !== 'removed' && <p className="adm-row-link"><a href={`/athar/${r.slug}`} target="_blank" rel="noopener" dir="ltr">/athar/{r.slug}</a>
                  <button type="button" onClick={() => copy(r.slug)}>{copied === r.slug ? 'تم النسخ ✓' : 'نسخ الرابط'}</button></p>}
                <p className="adm-row-meta"><span>أُنشئت {day(r.created_at)}</span><span>صاحبها: {r.owner ? <bdi dir="ltr">{r.owner}</bdi> : 'بلا حساب'}</span>
                  <span>{N(r.items)} عنصرًا للقراءة</span><span>دعاء {N(r.dua)} · قراءة {N(r.read)} · تسبيح {N(r.tasbeeh)}</span></p>
              </div>
              {r.status !== 'removed' && <div className="adm-row-act">
                <a className="btn ghost small" href={`/athar/${r.slug}`} target="_blank" rel="noopener">فتح ↗</a>
                {r.status === 'active' ? <button type="button" className="btn ghost small" disabled={busy === r.id} onClick={() => act(r.id, 'freeze')}>أوقفها</button>
                  : <button type="button" className="btn small" disabled={busy === r.id} onClick={() => act(r.id, 'approve')}>أعِد نشرها</button>}
                {r.status === 'active' && <button type="button" className="btn ghost small" disabled={busy === r.id} onClick={() => act(r.id, r.featured ? 'unfeature' : 'feature')}>{r.featured ? 'ألغِ التمييز' : '★ ميّزها'}</button>}
                <button type="button" className="btn ghost small adm-danger" disabled={busy === r.id} onClick={() => act(r.id, 'remove')}>احذفها</button>
              </div>}
            </li>))}</ul>)}
        {(page > 0 || d.list.more) && <div className="adm-pager"><button type="button" className="btn ghost small" disabled={page === 0} onClick={() => again(q, f, page - 1)}>‹ الأحدث</button><span>صفحة {N(page + 1)}</span><button type="button" className="btn ghost small" disabled={!d.list.more} onClick={() => again(q, f, page + 1)}>الأقدم ›</button></div>}
      </section>
    </>
  );
}
