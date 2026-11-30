'use client';
import { useEffect, useState } from 'react';
import qrcode from 'qrcode-generator';
const H = { 'content-type': 'application/json', 'x-noor-admin': '1' };
/** Two-step sign-in for the admin area: the owner scans a code with an authenticator app, confirms once, and from then on
 *  the admin sign-in also asks for the app's 6-digit code. The secret is shown only here, once, on the owner's own screen. */
export default function AdminTotp() {
  const [on, setOn] = useState<boolean | null>(null); const [setup, setSetup] = useState<{ secret: string; svg: string } | null>(null);
  const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => fetch('/api/admin/totp', { cache: 'no-store' }).then((r) => r.json()).then((j) => setOn(!!j.on)).catch(() => setOn(false));
  useEffect(() => { void load(); }, []);
  const call = async (body: Record<string, string>) => { setBusy(true); setMsg(''); const r = await fetch('/api/admin/totp', { method: 'POST', headers: H, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); setBusy(false); if (!r.ok) setMsg(j.error ?? 'تعذّر الطلب.'); return r.ok ? j : null; };
  const start = async () => { const j = await call({ action: 'start' }); if (!j) return; const q = qrcode(0, 'M'); q.addData(j.uri); q.make(); setSetup({ secret: j.secret, svg: q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }) }); };
  const confirm = async (e: React.FormEvent) => { e.preventDefault(); if (await call({ action: 'confirm', code })) { setSetup(null); setCode(''); setMsg('تم تفعيل التحقق بخطوتين. من الآن يطلب الدخول كود التطبيق.'); void load(); } };
  const off = async (e: React.FormEvent) => { e.preventDefault(); if (await call({ action: 'off', code })) { setCode(''); setMsg('أُوقف التحقق بخطوتين.'); void load(); } };
  const signOutAll = async () => { if (!confirm0('إنهاء كل جلسات الإدارة على كل الأجهزة؟ ستحتاج الدخول من جديد.')) return; await fetch('/api/admin/login?all=1', { method: 'DELETE' }); location.reload(); };
  if (on === null) return null;
  const box = <input inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="الكود (6 أرقام)" value={code} onChange={(e) => setCode(e.target.value)} aria-label="كود التحقق" dir="ltr" style={{ maxWidth: 180 }} />;
  return (
    <section className="card" style={{ marginTop: 16 }}>
      <h2 style={{ marginTop: 0 }}>أمان لوحة التحكم</h2>
      <p className="note">التحقق بخطوتين: {on ? 'مفعّل' : 'غير مفعّل'}. جلسة الإدارة تنتهي تلقائيًا بعد 8 ساعات.</p>
      {!on && !setup && <button type="button" className="btn" disabled={busy} onClick={() => void start()}>فعّل التحقق بخطوتين</button>}
      {setup && (
        <form onSubmit={confirm} style={{ display: 'grid', gap: 10, maxWidth: 420 }}>
          <p>١) افتح تطبيق مصادقة على هاتفك (Google Authenticator أو Microsoft Authenticator أو ما يشبههما) وامسح هذا الرمز:</p>
          <div style={{ width: 200, background: '#fff', padding: 8, borderRadius: 12 }} dangerouslySetInnerHTML={{ __html: setup.svg }} />
          <p className="note">أو أدخل المفتاح يدويًا: <code dir="ltr" style={{ wordBreak: 'break-all' }}>{setup.secret}</code>. لا ترسله لأحد ولا تكتبه في أي محادثة.</p>
          <p>٢) اكتب الكود الذي يظهر في التطبيق:</p>
          <div className="row">{box}<button className="btn" disabled={busy || code.replace(/\s/g, '').length !== 6}>تأكيد وتفعيل</button></div>
        </form>)}
      {on && (
        <form onSubmit={off} className="row" style={{ alignItems: 'center' }}>{box}<button className="btn ghost" disabled={busy || code.replace(/\s/g, '').length !== 6}>أوقف التحقق بخطوتين</button></form>)}
      <p style={{ marginTop: 12 }}><button type="button" className="btn ghost small" onClick={() => void signOutAll()}>أنهِ كل جلسات الإدارة على كل الأجهزة</button></p>
      {on && <p className="note">إن فقدت هاتفك: يُوقَف التحقق من الخادم بحذف صف جدول admin_totp (انظر docs/SECURITY.md).</p>}
      {msg && <p className="note" role="status">{msg}</p>}
    </section>
  );
}
const confirm0 = (m: string) => window.confirm(m);
