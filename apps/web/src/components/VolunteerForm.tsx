'use client';
import { useState } from 'react';
const L: [string, string][] = [['fr', 'Français'], ['ur', 'اردو'], ['tr', 'Türkçe'], ['id', 'Indonesia'], ['es', 'Español'], ['de', 'Deutsch'], ['ru', 'Русский'], ['bn', 'বাংলা'], ['ms', 'Melayu'], ['en', 'English'], ['other', 'لغة أخرى']];
export default function VolunteerForm() {
  const [f, setF] = useState({ name: '', show_name: false, contact: '', native: '', langs: [] as string[], role: 'translate', note: '', consent: false });
  const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setMsg('');
    const r = await fetch('/api/volunteer', { method: 'POST', headers: { 'content-type': 'application/json', 'x-noor': '1' }, body: JSON.stringify(f) }); const j = await r.json().catch(() => ({}));
    setBusy(false); if (!r.ok) { setMsg(j.error ?? 'تعذّر الإرسال.'); return; } setOk(true); };
  if (ok) return <p className="card">جزاك الله خيرًا. وصل طلبك، وسنتواصل معك قريبًا إن شاء الله.</p>;
  return (
    <form className="card athar-form" onSubmit={send} style={{ display: 'grid', gap: 10 }}>
      <label>الاسم (اختياري)<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} /></label>
      <label className="row"><input type="checkbox" checked={f.show_name} onChange={(e) => setF({ ...f, show_name: e.target.checked })} /> أظهروا اسمي في صفحة الشكر (وإلا يبقى الاسم مخفيًا عن الزوار)</label>
      <label>وسيلة التواصل (بريد أو واتساب)<input required value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} maxLength={160} dir="ltr" /></label>
      <label>لغتك الأم<input required value={f.native} onChange={(e) => setF({ ...f, native: e.target.value })} maxLength={40} /></label>
      <fieldset><legend>اللغات التي تجيدها</legend><div className="chips" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{L.map(([k, n]) => <label key={k} className="btn ghost small"><input type="checkbox" checked={f.langs.includes(k)} onChange={(e) => setF({ ...f, langs: e.target.checked ? [...f.langs, k] : f.langs.filter((x) => x !== k) })} /> {n}</label>)}</div></fieldset>
      <fieldset><legend>تحب تساعد في</legend>{[['translate', 'الترجمة'], ['review', 'المراجعة'], ['both', 'الاثنين']].map(([k, n]) => <label key={k} style={{ marginInlineEnd: 12 }}><input type="radio" name="role" checked={f.role === k} onChange={() => setF({ ...f, role: k })} /> {n}</label>)}</fieldset>
      <label>ملاحظة أو مقترح ترجمة (اختياري)<textarea rows={4} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={2000} /></label>
      <label className="row"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /> أوافق على استخدام ترجماتي ونشرها في «نور لأمي» بعد مراجعتها، صدقةً جارية دون مقابل.</label>
      {msg && <p className="note" role="alert">{msg}</p>}
      <button className="btn" disabled={busy || !f.consent}>أرسل الطلب</button>
    </form>
  );
}
