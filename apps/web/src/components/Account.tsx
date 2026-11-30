'use client';
import Loading from './Loading';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readMine, rememberPage } from './AtharForm';

type Page = { slug: string; display_name: string; listed: boolean; status: string };
type Data = { user: { email: string; password?: boolean } | null; pages?: Page[]; mail: boolean };
const H = { 'content-type': 'application/json', 'x-noor': '1' };
const post = async (url: string, body: unknown) => { const r = await fetch(url, { method: 'POST', headers: H, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); return { ok: r.ok, error: (j as { error?: string }).error, verify: !!(j as { verify?: boolean }).verify }; };

/** English wording of this screen (and of the server's most common answers), keyed by the Arabic text. */
const EN: Record<string, string> = { "إخفاء": "Hide", "إظهار": "Show", "كلمتا المرور غير متطابقتين.": "The two passwords do not match.", "تعذّر الطلب. حاول مرة أخرى.": "The request failed. Please try again.", "تم حفظ كلمة المرور. خرجت أجهزتك الأخرى من الحساب.": "Password saved. Your other devices were signed out.", "تعذّر الحفظ.": "Could not save.", "الحساب": "Account", "تسجيل الدخول": "Sign in", "إنشاء حساب": "Create account", "إنشاء حساب جديد": "Create a new account", "نسيت كلمة المرور": "Forgot password", "البريد الإلكتروني": "Email address", "كلمة المرور": "Password", "تأكيد كلمة المرور": "Confirm password", "8 أحرف على الأقل. نحفظ بريدك وبصمة مشفّرة لكلمة المرور فقط، ولا نرسل إليك أي رسائل دعائية.": "At least 8 characters. We keep only your email and a hash of your password, and never send promotional email.", "الاستعادة بالبريد غير مفعّلة الآن.": "Password reset by email is not available right now.", "أنشئ الحساب": "Create account", "أرسل رابط التعيين": "Send reset link", "ادخل": "Sign in", "نسيت كلمة المرور؟": "Forgot password?", "رجوع": "Back", "حسابي": "My account", "اصنع صفحة جديدة": "Create a new page", "تسجيل الخروج": "Sign out", "لا توجد أجهزة أخرى داخلة بهذا الحساب.": "No other device is signed in to this account.", "تعذّر الطلب.": "The request failed.", "الخروج من كل الأجهزة الأخرى": "Sign out of all other devices", "صفحاتي": "My pages", "لا توجد صفحات في حسابك بعد.": "There are no pages in your account yet.", "موقوفة للمراجعة": "Paused for review", "ظاهرة في الدليل": "Listed in the directory", "بالرابط فقط": "By link only", "تغيير كلمة المرور": "Change password", "عيّن كلمة مرور لحسابك": "Set a password for your account", "كلمة المرور الحالية": "Current password", "كلمة المرور الجديدة": "New password", "تأكيد كلمة المرور الجديدة": "Confirm new password", "احفظ كلمة المرور": "Save password", "حذف الحساب": "Delete account", "يُحذف بريدك وجلساتك. تبقى صفحاتك منشورة، ويمكن تعديلها برابط التعديل الخاص بكل صفحة.": "Your email and sessions are deleted. Your pages stay online and can still be edited with each page’s private edit link.", "حذف الحساب نهائيًا؟": "Delete the account permanently?", "احذف حسابي": "Delete my account", "البريد أو كلمة المرور غير صحيحة.": "The email or password is not correct.", "اكتب بريدًا إلكترونيًا صحيحًا.": "Enter a valid email address.", "اكتب البريد وكلمة المرور.": "Enter your email and password.", "محاولات كثيرة. حاول بعد ساعة.": "Too many attempts. Try again in an hour.", "محاولات كثيرة. حاول بعد ربع ساعة.": "Too many attempts. Try again in 15 minutes.", "هذا الحساب موقوف.": "This account is suspended.", "الحساب لم يُفعَّل بعد. افتح رابط التفعيل الذي وصل بريدك، أو سجّل من جديد ليصلك رابط آخر.": "This account is not confirmed yet. Open the confirmation link we emailed you, or sign up again to get a new link.", "تعذّر إرسال البريد الآن. حاول لاحقًا.": "We could not send the email right now. Please try later.", "كلمة المرور الحالية غير صحيحة.": "The current password is not correct.", "هذا البريد له حساب بالفعل. سجّل الدخول، أو استخدم «نسيت كلمة المرور».": "This email already has an account. Sign in, or use “Forgot password”." };
let LANG: 'ar' | 'en' = 'ar';
const L = (s: string) => (LANG === 'en' ? EN[s] ?? s : s);
/** Password field with a show/hide toggle. */
export function Pw({ id, label, value, set, auto }: { id: string; label: string; value: string; set: (v: string) => void; auto: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field"><label htmlFor={id}>{label}</label>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input id={id} type={show ? 'text' : 'password'} required minLength={8} maxLength={128} autoComplete={auto} dir="ltr" value={value} onChange={(e) => set(e.target.value)} style={{ flex: 1 }} />
        <button type="button" className="btn ghost" aria-pressed={show} onClick={() => setShow(!show)}>{show ? L('إخفاء') : L('إظهار')}</button>
      </div></div>
  );
}

/** Optional account: register or sign in with email + password; lists the pages this account can edit. */
export default function Account({ lang = 'ar' }: { lang?: 'ar' | 'en' }) {
  LANG = lang; const en = lang === 'en';
  const [d, setD] = useState<Data | null>(null);
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [sent, setSent] = useState(false); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const [cur, setCur] = useState(''); const [np, setNp] = useState(''); const [np2, setNp2] = useState(''); const [pmsg, setPmsg] = useState('');
  const load = async () => {
    const r = await fetch('/api/account', { cache: 'no-store' }); const j: Data = await r.json(); setD(j);
    if (j.user) {
      // Move pages created on this device into the account (each proved by its edit token).
      const mine = readMine(); const owned = new Set((j.pages ?? []).map((p) => p.slug));
      const pages = Object.entries(mine).filter(([s]) => !owned.has(s)).map(([slug, token]) => ({ slug, token }));
      if (pages.length) {
        const c = await fetch('/api/account/claim', { method: 'POST', headers: H, body: JSON.stringify({ pages }) }).then((x) => x.json()).catch(() => ({ claimed: 0 }));
        if (c.claimed) { setMsg((en ? `${c.claimed} page(s) from this device were added to your account.` : `أُضيفت ${c.claimed} من صفحات هذا الجهاز إلى حسابك.`)); const r2 = await fetch('/api/account', { cache: 'no-store' }); setD(await r2.json()); }
      }
      for (const p of j.pages ?? []) rememberPage(p.slug, p.display_name);
    }
  };
  useEffect(() => { void load(); }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    if (mode === 'up' && pw !== pw2) { setMsg(L('كلمتا المرور غير متطابقتين.')); return; }
    setBusy(true);
    const r = mode === 'forgot' ? await post('/api/account/forgot', { email }) : await post(mode === 'up' ? '/api/account/register' : '/api/account/signin', { email, password: pw });
    setBusy(false);
    if (!r.ok) { setMsg(L(r.error ?? 'تعذّر الطلب. حاول مرة أخرى.')); return; }
    if (mode === 'forgot' || r.verify) setSent(true); else { setPw(''); setPw2(''); await load(); }
    if (r.verify) { setPw(''); setPw2(''); }
  };
  const change = async (e: React.FormEvent) => {
    e.preventDefault(); setPmsg('');
    if (np !== np2) { setPmsg(L('كلمتا المرور غير متطابقتين.')); return; }
    const r = await post('/api/account/password', { current: cur, password: np });
    if (r.ok) { setCur(''); setNp(''); setNp2(''); setPmsg(L('تم حفظ كلمة المرور. خرجت أجهزتك الأخرى من الحساب.')); setD((x) => x && x.user ? { ...x, user: { ...x.user, password: true } } : x); } else setPmsg(L(r.error ?? 'تعذّر الحفظ.'));
  };
  if (!d) return <Loading lang={lang} lines={4} />;
  if (!d.user) return (
    <section className="card account-card">
      <div className="row" role="tablist" aria-label={L('الحساب')}>
        <button type="button" role="tab" aria-selected={mode === 'in'} className={mode === 'in' ? 'btn' : 'btn ghost'} onClick={() => { setMode('in'); setMsg(''); setSent(false); }}>{L('تسجيل الدخول')}</button>
        <button type="button" role="tab" aria-selected={mode === 'up'} className={mode === 'up' ? 'btn' : 'btn ghost'} onClick={() => { setMode('up'); setMsg(''); setSent(false); }}>{L('إنشاء حساب')}</button>
      </div>
      <h2>{mode === 'up' ? L('إنشاء حساب جديد') : mode === 'forgot' ? L('نسيت كلمة المرور') : L('تسجيل الدخول')}</h2>
      {mode === 'up' && sent ? (
        <p role="status">{en ? <>We sent a confirmation link to <strong dir="ltr">{email}</strong>, valid for 24 hours. Open it to finish creating the account, and check your spam folder too. If this address already has an account, the email says so instead.</> : <>أرسلنا إلى <strong dir="ltr">{email}</strong> رسالة فيها رابط التفعيل، صالح 24 ساعة. افتحه ليكتمل إنشاء الحساب. انظر أيضًا في الرسائل غير المرغوب فيها. إن كان لهذا البريد حساب من قبل فستصله رسالة تذكّره بذلك.</>}</p>
      ) : mode === 'forgot' && sent ? (
        <p role="status">{en ? <>If <strong dir="ltr">{email}</strong> has an account, it will receive a link to set a new password, valid for 30 minutes. Check your spam folder too.</> : <>إن كان للبريد <strong dir="ltr">{email}</strong> حساب، فستصله رسالة فيها رابط لتعيين كلمة مرور جديدة خلال 30 دقيقة. انظر أيضًا في الرسائل غير المرغوب فيها.</>}</p>
      ) : (
        <form onSubmit={submit} className="grid" style={{ gap: 12 }}>
          <div className="field"><label htmlFor="acc-email">{L('البريد الإلكتروني')}</label>
            <input id="acc-email" type="email" required autoComplete={mode === 'up' ? 'email' : 'username'} dir="ltr" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {mode !== 'forgot' && <Pw id="acc-pw" label={L('كلمة المرور')} value={pw} set={setPw} auto={mode === 'up' ? 'new-password' : 'current-password'} />}
          {mode === 'up' && <><Pw id="acc-pw2" label={L('تأكيد كلمة المرور')} value={pw2} set={setPw2} auto="new-password" /><p className="note" style={{ margin: 0 }}>{L('8 أحرف على الأقل. نحفظ بريدك وبصمة مشفّرة لكلمة المرور فقط، ولا نرسل إليك أي رسائل دعائية.')}</p></>}
          {mode === 'forgot' && !d.mail && <p className="note">{L('الاستعادة بالبريد غير مفعّلة الآن.')}</p>}
          <div className="row">
            <button className="btn" disabled={busy || (mode === 'forgot' && !d.mail)}>{busy ? '…' : mode === 'up' ? L('أنشئ الحساب') : mode === 'forgot' ? L('أرسل رابط التعيين') : L('ادخل')}</button>
            {mode === 'in' && <button type="button" className="btn ghost" onClick={() => { setMode('forgot'); setMsg(''); }}>{L('نسيت كلمة المرور؟')}</button>}
            {mode === 'forgot' && <button type="button" className="btn ghost" onClick={() => { setMode('in'); setMsg(''); }}>{L('رجوع')}</button>}
          </div>
        </form>
      )}
      {msg && <p className="note" role="alert">{msg}</p>}
    </section>
  );
  return (
    <div className="grid">
      <section className="card account-card">
        <p className="eyebrow">{L('حسابي')}</p>
        <h2 dir="ltr" style={{ textAlign: 'start' }}>{d.user.email}</h2>
        {msg && <p className="note" role="status">{msg}</p>}
        <div className="row">
          <Link className="btn" href={en ? '/athar#new' : '/athar#new'}>{L('اصنع صفحة جديدة')}</Link>
          <button type="button" className="btn ghost" onClick={async () => { await fetch('/api/account/logout', { method: 'POST', headers: H }); location.reload(); }}>{L('تسجيل الخروج')}</button>
          <button type="button" className="btn ghost" onClick={async () => { const r = await fetch('/api/account/sessions', { method: 'DELETE', headers: H }); const j = await r.json().catch(() => ({})); setMsg(r.ok ? (j.ended ? (en ? `Signed out of ${j.ended} other device(s). This device is still signed in.` : `تم تسجيل الخروج من ${j.ended} جهاز آخر. هذا الجهاز ما زال داخلًا.`) : L('لا توجد أجهزة أخرى داخلة بهذا الحساب.')) : (j.error ?? L('تعذّر الطلب.'))); }}>{L('الخروج من كل الأجهزة الأخرى')}</button>
        </div>
      </section>
      <section className="card">
        <h2>{L('صفحاتي')}</h2>
        {(d.pages ?? []).length === 0 ? <p className="note">{L('لا توجد صفحات في حسابك بعد.')}</p> : (
          <ul className="athar-dir">{d.pages!.map((p) => (
            <li key={p.slug}><Link href={`/athar/${p.slug}`}><strong>{p.display_name}</strong><small>{p.status === 'frozen' ? L('موقوفة للمراجعة') : p.listed ? L('ظاهرة في الدليل') : L('بالرابط فقط')}</small></Link></li>
          ))}</ul>
        )}
      </section>
      <details className="card" open={d.user.password === false}><summary>{d.user.password ? L('تغيير كلمة المرور') : L('عيّن كلمة مرور لحسابك')}</summary>
        <form onSubmit={change} className="grid" style={{ gap: 12, marginTop: 12 }}>
          <input type="email" autoComplete="username" value={d.user.email} readOnly hidden />
          {d.user.password && <Pw id="acc-cur" label={L('كلمة المرور الحالية')} value={cur} set={setCur} auto="current-password" />}
          <Pw id="acc-np" label={L('كلمة المرور الجديدة')} value={np} set={setNp} auto="new-password" />
          <Pw id="acc-np2" label={L('تأكيد كلمة المرور الجديدة')} value={np2} set={setNp2} auto="new-password" />
          <div className="row"><button className="btn">{L('احفظ كلمة المرور')}</button></div>
          {pmsg && <p className="note" role="status">{pmsg}</p>}
        </form>
      </details>
      <details className="card"><summary>{L('حذف الحساب')}</summary>
        <p className="note">{L('يُحذف بريدك وجلساتك. تبقى صفحاتك منشورة، ويمكن تعديلها برابط التعديل الخاص بكل صفحة.')}</p>
        <button type="button" className="btn ghost" onClick={async () => { if (!confirm(L('حذف الحساب نهائيًا؟'))) return; await fetch('/api/account', { method: 'DELETE', headers: H }); location.reload(); }}>{L('احذف حسابي')}</button>
      </details>
    </div>
  );
}
