'use client';
import { useEffect, useState } from 'react';
type V = { id: number; name: string; show_name: boolean; contact: string; native: string; langs: string[]; role: string; note: string; status: string; created_at: string };
const ST: Record<string, string> = { new: 'جديد', contacted: 'تم التواصل', active: 'نشط', declined: 'معتذر' }; const RO: Record<string, string> = { translate: 'ترجمة', review: 'مراجعة', both: 'ترجمة ومراجعة' };
export default function AdminVolunteers() {
  const [list, setList] = useState<V[]>([]);
  const load = async () => { const r = await fetch('/api/admin/volunteers', { cache: 'no-store' }); if (r.ok) setList((await r.json()).items); };
  useEffect(() => { void load(); }, []);
  const set = async (id: number, status: string) => { await fetch('/api/admin/volunteers', { method: 'POST', headers: { 'content-type': 'application/json', 'x-noor-admin': '1' }, body: JSON.stringify({ id, status }) }); void load(); };
  return (
    <section className="card" style={{ marginTop: 16 }}><h2 style={{ marginTop: 0 }}>متطوعو الترجمة ({list.length})</h2>
      {!list.length ? <p className="note">لا طلبات بعد. صفحة التطوع: /contribute/translate</p> : <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 8 }}>{list.map((v) => (
        <li key={v.id} className="card" style={{ padding: 12 }}><strong>{v.name || 'بدون اسم'}</strong> — {v.native} · {v.langs.join('، ')} · {RO[v.role]} · <span dir="ltr">{v.contact}</span>
          {v.note && <p style={{ whiteSpace: 'pre-line', margin: '6px 0' }}>{v.note}</p>}
          <div className="row">{Object.entries(ST).map(([k, n]) => <button key={k} type="button" className={`btn small${v.status === k ? '' : ' ghost'}`} onClick={() => set(v.id, k)}>{n}</button>)}</div></li>))}</ul>}
    </section>
  );
}
