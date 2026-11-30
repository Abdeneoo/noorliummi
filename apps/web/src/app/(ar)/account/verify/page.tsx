'use client';
import { useEffect, useState } from 'react';
/** The sign-up confirmation link lands here (token in the URL fragment, sent to the server only by this page). */
export default function Verify() {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(true);
  useEffect(() => {
    const t = (location.hash.match(/^#t=([a-f0-9]{64})$/) ?? [])[1] ?? '';
    if (!t) { setBusy(false); setMsg('الرابط غير صالح. افتحه كما وصلك في البريد.'); return; }
    fetch('/api/account/verify', { method: 'POST', headers: { 'content-type': 'application/json', 'x-noor': '1' }, body: JSON.stringify({ token: t }) })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (r.ok) { history.replaceState(null, '', '/account'); location.href = '/account'; } else { setBusy(false); setMsg(j.error ?? 'تعذّر التفعيل.'); } })
      .catch(() => { setBusy(false); setMsg('تعذّر الاتصال. حاول مرة أخرى.'); });
  }, []);
  return (
    <article className="card" style={{ maxWidth: 520, margin: '40px auto' }}>
      <h1>تفعيل الحساب</h1>
      {busy ? <p className="note" aria-busy="true">جارٍ التفعيل…</p> : <><p className="note" role="alert">{msg}</p><p><a className="btn" href="/account">صفحة الحساب</a></p></>}
    </article>
  );
}
