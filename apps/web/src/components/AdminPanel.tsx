'use client';
import { useCallback, useEffect, useState } from 'react';
import Icon from './Icon';
import AdminAdhan from './AdminAdhan';
import AdminErrors from './AdminErrors';
import AdminStats from './AdminStats';
import AdminUsers from './AdminUsers';
import AdminTotp from './AdminTotp';
import AdminReports from './AdminReports';
import AdminReview from './AdminReview';
import AdminLessons from './AdminLessons';
import AdminContent from './AdminContent';
import AdminRights from './AdminRights';
import AdminReviews from './AdminReviews';
import AdminVolunteers from './AdminVolunteers';
import AdminAthar from './AdminAthar';
import AdminRadio from './AdminRadio';
import { REVIEW } from '@/lib/review-items';

/** The admin console: sign-in (account or server token), a grouped sidebar with live badges, an overview, and one screen per task. */
const H = { 'content-type': 'application/json', 'x-noor-admin': '1' };
type Sum = { textReports: number; atharReports: number; atharFrozen: number; volunteersNew: number; reviewNotes: number; reviewers: number; users: number; usersWeek: number; athar: number; visitsToday: number; visitsWeek: number; visitsPrevWeek: number; updates: { at: string; changes: string[] } | null; me: string | null; daily?: { day: string; n: number }[]; latestAthar?: { slug: string; display_name: string; created_at: string; listed: boolean; status: string }[]; atharAll?: number; atharWeek?: number; atharActs?: number; atharPhotos?: number };
type Key = 'home' | 'stats' | 'radio' | 'athar' | 'reports' | 'content' | 'adhan' | 'broadcast' | 'rights' | 'review' | 'users' | 'volunteers' | 'errors' | 'security';
const NAV: { group: string; items: { k: Key; t: string; icon: string; d: string; badge?: (s: Sum) => number }[] }[] = [
  { group: 'عام', items: [
    { k: 'home', t: 'نظرة عامة', icon: 'grid', d: 'ما يحتاج قرارك الآن، وأرقام الموقع في لمحة.' },
    { k: 'stats', t: 'الإحصاءات', icon: 'clock', d: 'الزيارات وأكثر الأقسام استخدامًا. بلا تتبع للأفراد.' },
  ] },
  { group: 'الزوار وما يصنعونه', items: [
    { k: 'athar', t: 'صفحات الأثر', icon: 'sadaqah', d: 'كل صفحة باسمها ورابطها، والبلاغات والصور التي تنتظر قرارك.', badge: (s) => s.atharReports + s.atharFrozen + (s.atharPhotos ?? 0) },
    { k: 'users', t: 'الحسابات', icon: 'child', d: 'حسابات الزوار: بحث، حظر، تسجيل خروج.' },
    { k: 'reports', t: 'بلاغات الأخطاء', icon: 'shield', d: 'ما بلّغ عنه الزوار من أخطاء في النصوص.', badge: (s) => s.textReports },
    { k: 'volunteers', t: 'متطوعو الترجمة', icon: 'globe', d: 'من عرضوا المساعدة في مراجعة الترجمات.', badge: (s) => s.volunteersNew },
  ] },
  { group: 'الصوتيات والبث', items: [
    { k: 'radio', t: 'إذاعة نور لأمي', icon: 'live', d: 'المحطات وحالتها ومكتبات التسجيلات.' },
    { k: 'broadcast', t: 'البث والدروس', icon: 'live', d: 'بث الحرمين، وإخفاء أو إغلاق قسم الدروس.' },
    { k: 'adhan', t: 'أصوات الأذان', icon: 'bell', d: 'تسجيلات الأذان ومصدر كل واحد وحالته.' },
  ] },
  { group: 'المصادر والحقوق', items: [
    { k: 'content', t: 'المحتوى والمصادر', icon: 'book', d: 'ما في الموقع من كل مصدر، وفحص الروابط والتحديثات.' },
    { k: 'rights', t: 'سجل الحقوق', icon: 'hadith', d: 'الأذونات: ما طُلب، وما وُوفق عليه، وما هو محجوز.' },
    { k: 'review', t: 'المراجعة الشرعية', icon: 'names', d: 'المراجعون وملاحظاتهم، وحالة مراجعة كل قسم.', badge: (s) => s.reviewNotes },
  ] },
  { group: 'النظام', items: [
    { k: 'security', t: 'أمان اللوحة', icon: 'shield', d: 'التحقق بخطوتين وإنهاء جلسات الإدارة.' },
    { k: 'errors', t: 'سجل الأخطاء', icon: 'tools', d: 'أخطاء تقنية سجّلها الموقع.' },
  ] },
];
const DESC = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.k, i.d]))) as Record<Key, string>;
const TITLE = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.k, i.t]))) as Record<Key, string>;
const N = (n: number) => n.toLocaleString('ar-EG');

function Login({ onDone, needCode }: { onDone: () => void; needCode: boolean }) {
  const [token, setToken] = useState(''); const [code, setCode] = useState(''); const [ask, setAsk] = useState(needCode); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const send = async (body: Record<string, string>) => {
    setBusy(true); setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: H, body: JSON.stringify({ ...body, ...(code ? { code } : {}) }) }); const j = await r.json().catch(() => ({})); setBusy(false);
    if (!r.ok) { if (j.totp) setAsk(true); setErr(j.error ?? 'تعذّر الدخول.'); return; } setToken(''); setCode(''); onDone();
  };
  const codeBox = ask ? <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} placeholder="كود التحقق (6 أرقام)" value={code} onChange={(e) => setCode(e.target.value)} aria-label="كود التحقق من تطبيق المصادقة" dir="ltr" /> : null;
  return (
    <div className="adm-login">
      <div className="adm-login-card">
        <span className="adm-logo"><Icon name="grid" /></span>
        <h1>لوحة التحكم</h1>
        <p className="note">ادخل بحسابك في الموقع؛ إن كان حساب إدارة تدخل مباشرة.</p>
        {needCode
          ? <form onSubmit={(e) => { e.preventDefault(); void send({ mode: 'account' }); }} style={{ display: 'grid', gap: 8 }}>{codeBox}<button className="btn" disabled={busy || code.replace(/\s/g, '').length !== 6}>دخول</button></form>
          : <a className="btn" href="/account">الدخول بالحساب</a>}
        <details className="adm-token"><summary>الدخول بالرمز (أول مرة فقط)</summary>
          <form onSubmit={(e) => { e.preventDefault(); void send({ token }); }} style={{ display: 'grid', gap: 8, marginTop: 10 }}>
            <input type="password" autoComplete="current-password" placeholder="رمز الإدارة" value={token} onChange={(e) => setToken(e.target.value)} aria-label="رمز الإدارة" />
            {!needCode && codeBox}
            <button className="btn ghost" disabled={busy || !token}>دخول</button>
            <p className="note">إن كنت مسجّلًا بحسابك الآن، يُربط حسابك بالإدارة فلا تحتاج الرمز بعدها. الرمز على الخادم فقط؛ لا تكتبه في أي محادثة.</p>
          </form></details>
        {err && <p className="note" role="alert">{err}</p>}
      </div>
    </div>
  );
}

function Home({ s, go }: { s: Sum; go: (k: Key) => void }) {
  const trend = s.visitsPrevWeek ? Math.round(((s.visitsWeek - s.visitsPrevWeek) / s.visitsPrevWeek) * 100) : null;
  const todo = [
    { n: s.textReports, t: 'بلاغات أخطاء مفتوحة', k: 'reports' as Key },
    { n: s.atharReports, t: 'بلاغات على صفحات أثر', k: 'athar' as Key },
    { n: s.atharFrozen, t: 'صفحات أثر موقوفة تنتظر قرارك', k: 'athar' as Key },
    { n: s.atharPhotos ?? 0, t: 'صور صفحات أثر تنتظر اعتمادك', k: 'athar' as Key },
    { n: s.reviewNotes, t: 'ملاحظات من المراجعين الشرعيين', k: 'review' as Key },
    { n: s.volunteersNew, t: 'طلبات تطوع جديدة للترجمة', k: 'volunteers' as Key },
  ].filter((x) => x.n > 0);
  return (
    <div className="adm-home">
      <ul className="adm-kpis">
        <li><span>زيارات اليوم</span><b>{N(s.visitsToday)}</b></li>
        <li><span>زيارات ٧ أيام</span><b>{N(s.visitsWeek)}</b>{trend !== null && <em className={trend >= 0 ? 'up' : 'down'}>{trend >= 0 ? '▲' : '▼'} {N(Math.abs(trend))}٪</em>}</li>
        <li><span>الحسابات</span><b>{N(s.users)}</b>{s.usersWeek > 0 && <em className="up">+{N(s.usersWeek)} هذا الأسبوع</em>}</li>
        <li><span>صفحات الأثر</span><b>{N(s.atharAll ?? s.athar)}</b>{(s.atharWeek ?? 0) > 0 && <em className="up">+{N(s.atharWeek ?? 0)} هذا الأسبوع</em>}</li>
        <li><span>دعاء وقراءة وتسبيح من صفحات الأثر</span><b>{N(s.atharActs ?? 0)}</b></li>
        <li><span>المراجعون الشرعيون</span><b>{N(s.reviewers)}</b></li>
      </ul>
      {s.daily && s.daily.length > 0 && (() => { const max = Math.max(1, ...s.daily!.map((x) => x.n)); return (
        <section className="adm-card"><h2>الزيارات في ١٤ يومًا</h2>
          <div className="adm-chart" role="img" aria-label={`الزيارات اليومية في آخر ١٤ يومًا، أعلاها ${N(max)}`}>
            {s.daily!.map((x) => <div key={x.day} title={`${x.day}: ${x.n}`}><b>{x.n ? N(x.n) : ''}</b><i style={{ height: `${Math.max(3, Math.round((x.n / max) * 100))}%` }} /><span>{N(Number(x.day.slice(8)))}</span></div>)}
          </div></section>); })()}
      <div className="adm-cols">
        <section className="adm-card"><h2>يحتاج انتباهك</h2>
          {todo.length ? <ul className="adm-todo">{todo.map((x) => <li key={x.t}><button type="button" onClick={() => go(x.k)}><b>{N(x.n)}</b><span>{x.t}</span><i aria-hidden="true">‹</i></button></li>)}</ul>
            : <p className="adm-empty">✓ لا شيء ينتظرك الآن.</p>}
        </section>
        <section className="adm-card"><h2>تحديثات دار الإسلام</h2>
          {s.updates ? <><p className="note">آخر فحص: {new Date(s.updates.at).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })}</p>
            {s.updates.changes.length ? <ul className="adm-list">{s.updates.changes.slice(0, 8).map((c) => <li key={c}>{c}</li>)}</ul> : <p className="adm-empty">✓ لا تغييرات.</p>}</>
            : <p className="note">يُفحص تلقائيًا كل سبت، أو من «المحتوى والمصادر».</p>}
        </section>
      </div>
      <section className="adm-card"><div className="adm-bar"><h2>أحدث صفحات الأثر</h2><button type="button" className="btn ghost small" onClick={() => go('athar')}>كل الصفحات ‹</button></div>
        {s.latestAthar && s.latestAthar.length ? <ul className="adm-latest">{s.latestAthar.map((a) => <li key={a.slug}><a href={`/athar/${a.slug}`} target="_blank" rel="noopener"><b>{a.display_name}</b></a>
          <span className={`adm-pill ${a.listed ? 'v-listed' : 'v-link'}`}>{a.listed ? 'في الدليل' : 'بالرابط فقط'}</span>{a.status === 'frozen' && <span className="adm-pill s-frozen">موقوفة</span>}
          <small>{new Date(a.created_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}</small></li>)}</ul> : <p className="adm-none">لم تُنشأ صفحات بعد.</p>}
      </section>
      <section className="adm-card"><h2>إجراءات سريعة</h2>
        <div className="adm-quick">
          <button type="button" onClick={() => go('review')}><Icon name="names" />أضف مراجعًا شرعيًا</button>
          <button type="button" onClick={() => go('content')}><Icon name="book" />افحص التحديثات والروابط</button>
          <button type="button" onClick={() => go('stats')}><Icon name="clock" />الإحصاءات التفصيلية</button>
          <a href="/" target="_blank" rel="noopener"><Icon name="home" />افتح الموقع</a>
        </div>
      </section>
    </div>
  );
}

export default function AdminPanel() {
  const [s, setS] = useState<Sum | null>(null); const [need, setNeed] = useState(false); const [needCode, setNeedCode] = useState(false); const [tab, setTab] = useState<Key>('home'); const [menu, setMenu] = useState(false); const [tick, setTick] = useState(0);
  const load = useCallback(async () => {
    let r = await fetch('/api/admin/summary', { cache: 'no-store' });
    if (r.status === 401) {
      const a = await fetch('/api/admin/login', { method: 'POST', headers: H, body: JSON.stringify({ mode: 'account' }) });
      if (a.ok) r = await fetch('/api/admin/summary', { cache: 'no-store' });
      else { const j = await a.json().catch(() => ({})); setNeedCode(!!j.totp); }
    }
    if (!r.ok) { setNeed(true); setS(null); return; }
    setNeed(false); setS(await r.json());
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { document.documentElement.setAttribute('data-admin', '1'); return () => document.documentElement.removeAttribute('data-admin'); }, []);
  useEffect(() => { try { const k = location.hash.slice(1) as Key; if (k && TITLE[k]) setTab(k); } catch { /* ignore */ } }, []);
  const go = (k: Key) => { setTab(k); setMenu(false); try { history.replaceState(null, '', `#${k}`); } catch { /* ignore */ } document.querySelector('.adm-main')?.scrollTo({ top: 0 }); window.scrollTo({ top: 0 }); };
  if (need) return <Login onDone={() => void load()} needCode={needCode} />;
  if (!s) return <p className="adm-loading" aria-busy="true">جارٍ التحميل…</p>;
  const titles = Object.fromEntries(REVIEW.flatMap((g) => g.items.map((i) => [i.key, i.title])));
  return (
    <div className={`adm${menu ? ' menu-open' : ''}`}>
      <aside className="adm-side" aria-label="أقسام اللوحة">
        <div className="adm-brand"><span className="adm-logo"><Icon name="grid" /></span><div><b>لوحة التحكم</b><small>نور لأمي</small></div></div>
        <nav>{NAV.map((g) => (
          <div key={g.group} className="adm-group"><p>{g.group}</p>
            {g.items.map((i) => { const b = i.badge?.(s) ?? 0; return (
              <button key={i.k} type="button" className={tab === i.k ? 'on' : ''} aria-current={tab === i.k ? 'page' : undefined} onClick={() => go(i.k)}>
                <Icon name={i.icon} /><span>{i.t}</span>{b > 0 && <em>{N(b)}</em>}
              </button>); })}
          </div>))}</nav>
        <div className="adm-me">{s.me ? <><small>مسجّل باسم</small><span dir="ltr">{s.me}</span></> : <small>دخول بالرمز</small>}
          <button type="button" className="btn ghost small" onClick={async () => { await fetch('/api/admin/login', { method: 'DELETE' }); setNeed(true); setS(null); }}>خروج</button></div>
      </aside>
      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-burger" onClick={() => setMenu(!menu)} aria-label="القائمة" aria-expanded={menu}>☰</button>
          <div className="adm-title"><h1>{TITLE[tab]}</h1><p>{DESC[tab]}</p></div>
          <div className="adm-top-act">
            <button type="button" className="btn ghost small" onClick={() => { void load(); setTick((t) => t + 1); }}>تحديث</button>
            <a className="btn ghost small" href="/" target="_blank" rel="noopener">الموقع ↗</a>
          </div>
        </header>
        <div className="adm-body" key={`${tab}-${tick}`}>
          {tab === 'home' && <Home s={s} go={go} />}
          {tab === 'stats' && <AdminStats />}
          {tab === 'radio' && <AdminRadio />}
          {tab === 'athar' && <AdminAthar onChange={() => void load()} />}
          {tab === 'reports' && <AdminReports />}
          {tab === 'content' && <AdminContent />}
          {tab === 'broadcast' && <><AdminReview part="live" /><AdminLessons /></>}
          {tab === 'adhan' && <AdminAdhan />}
          {tab === 'rights' && <AdminRights />}
          {tab === 'review' && <><AdminReviews titles={titles} /><AdminReview part="log" /></>}
          {tab === 'users' && <AdminUsers />}
          {tab === 'security' && <AdminTotp />}
          {tab === 'volunteers' && <AdminVolunteers />}
          {tab === 'errors' && <AdminErrors />}
        </div>
      </div>
      {menu && <button type="button" className="adm-scrim" aria-label="إغلاق القائمة" onClick={() => setMenu(false)} />}
    </div>
  );
}
