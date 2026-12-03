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
type Sum = { textReports: number; atharReports: number; atharFrozen: number; volunteersNew: number; reviewNotes: number; reviewers: number; users: number; usersWeek: number; athar: number; visitsToday: number; visitsWeek: number; visitsPrevWeek: number; updates: { at: string; changes: string[] } | null; me: string | null; daily?: { day: string; n: number }[]; latestAthar?: { slug: string; display_name: string; created_at: string; listed: boolean; status: string }[]; atharAll?: number; atharWeek?: number; atharActs?: number; atharPhotos?: number; latestUsers?: { email: string; created_at: string }[]; topToday?: { section: string; n: number }[] };
type Key = 'home' | 'stats' | 'radio' | 'athar' | 'reports' | 'content' | 'adhan' | 'broadcast' | 'rights' | 'review' | 'users' | 'volunteers' | 'errors' | 'security';
/** Seven places in the sidebar; related screens sit side by side as tabs inside one place. */
const TABS: Record<Key, { t: string; d: string; badge?: (s: Sum) => number }> = {
  home: { t: 'الرئيسية', d: 'ما يحتاج قرارك، وأرقام الموقع وآخر ما حدث.' },
  athar: { t: 'صفحات الأثر', d: 'كل صفحة باسمها ورابطها، والبلاغات والصور التي تنتظر قرارك.', badge: (s) => s.atharReports + s.atharFrozen + (s.atharPhotos ?? 0) },
  users: { t: 'الحسابات', d: 'حسابات الزوار: بحث، حظر، تسجيل خروج.' },
  reports: { t: 'بلاغات الأخطاء', d: 'ما بلّغ عنه الزوار من أخطاء في النصوص.', badge: (s) => s.textReports },
  volunteers: { t: 'متطوعو الترجمة', d: 'من عرضوا المساعدة في مراجعة الترجمات.', badge: (s) => s.volunteersNew },
  radio: { t: 'الإذاعة', d: 'المحطات وحالتها ومكتبات التسجيلات.' },
  broadcast: { t: 'البث والدروس', d: 'بث الحرمين، وإخفاء أو إغلاق قسم الدروس.' },
  adhan: { t: 'أصوات الأذان', d: 'تسجيلات الأذان ومصدر كل واحد وحالته.' },
  content: { t: 'المحتوى', d: 'ما في الموقع من كل مصدر، وفحص الروابط والتحديثات.' },
  rights: { t: 'الأذونات', d: 'ما طُلب، وما وُوفق عليه، وما هو محجوز.' },
  review: { t: 'المراجعة الشرعية', d: 'المراجعون وملاحظاتهم، وحالة مراجعة كل قسم.', badge: (s) => s.reviewNotes },
  stats: { t: 'الإحصاءات', d: 'الزيارات وأكثر الأقسام استخدامًا. بلا تتبع للأفراد.' },
  security: { t: 'أمان اللوحة', d: 'التحقق بخطوتين وإنهاء جلسات الإدارة.' },
  errors: { t: 'سجل الأخطاء', d: 'أخطاء تقنية سجّلها الموقع.' },
};
const SECT: { t: string; icon: string; tabs: Key[] }[] = [
  { t: 'الرئيسية', icon: 'home', tabs: ['home'] },
  { t: 'صفحات الأثر', icon: 'sadaqah', tabs: ['athar'] },
  { t: 'المستخدمون', icon: 'child', tabs: ['users', 'reports', 'volunteers'] },
  { t: 'الصوتيات والبث', icon: 'live', tabs: ['radio', 'broadcast', 'adhan'] },
  { t: 'المصادر والحقوق', icon: 'book', tabs: ['content', 'rights', 'review'] },
  { t: 'الإحصاءات', icon: 'clock', tabs: ['stats'] },
  { t: 'الإعدادات', icon: 'tools', tabs: ['security', 'errors'] },
];
const N = (n: number) => n.toLocaleString('en-US');
const dShort = (x: string) => new Date(x).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' });
const SEC_NAMES: Record<string, string> = { home: 'الرئيسية', quran: 'القرآن', adhkar: 'الأذكار', prayer: 'الصلاة', tasbeeh: 'التسبيح', athar: 'صفحات الأثر', duas: 'الأدعية', hadith: 'الحديث', books: 'الكتب', radio: 'الإذاعة', other: 'صفحات أخرى', tafsir: 'التفسير', library: 'المكتبة', fiqh: 'الفقه' };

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
    { n: s.atharPhotos ?? 0, t: 'صور تنتظر الاعتماد', k: 'athar' as Key },
    { n: s.atharReports, t: 'بلاغات على صفحات أثر', k: 'athar' as Key },
    { n: s.atharFrozen, t: 'صفحات أثر موقوفة', k: 'athar' as Key },
    { n: s.textReports, t: 'بلاغات أخطاء', k: 'reports' as Key },
    { n: s.reviewNotes, t: 'ملاحظات المراجعين', k: 'review' as Key },
    { n: s.volunteersNew, t: 'طلبات تطوع', k: 'volunteers' as Key },
  ].filter((x) => x.n > 0);
  const max = Math.max(1, ...(s.daily ?? []).map((x) => x.n));
  return (
    <div className="adm-home">
      <section className={`ac-alert${todo.length ? '' : ' ok'}`} aria-label="يحتاج قرارك">
        <b>{todo.length ? 'يحتاج قرارك' : '✓ لا شيء ينتظر قرارك الآن'}</b>
        {todo.map((x) => <button key={x.t} type="button" onClick={() => go(x.k)}><i>{N(x.n)}</i>{x.t}</button>)}
      </section>
      <ul className="ac-kpis">
        <li><span>زيارات اليوم</span><b>{N(s.visitsToday)}</b></li>
        <li><span>زيارات 7 أيام</span><b>{N(s.visitsWeek)}</b>{trend !== null && <em className={trend >= 0 ? 'up' : 'down'}>{trend >= 0 ? '▲' : '▼'} {N(Math.abs(trend))}%</em>}</li>
        <li><span>صفحات الأثر</span><b>{N(s.atharAll ?? s.athar)}</b>{(s.atharWeek ?? 0) > 0 && <em className="up">+{N(s.atharWeek ?? 0)} هذا الأسبوع</em>}</li>
        <li><span>دعاء وقراءة وتسبيح فيها</span><b>{N(s.atharActs ?? 0)}</b></li>
        <li><span>الحسابات</span><b>{N(s.users)}</b>{s.usersWeek > 0 && <em className="up">+{N(s.usersWeek)} هذا الأسبوع</em>}</li>
        <li><span>المراجعون الشرعيون</span><b>{N(s.reviewers)}</b></li>
      </ul>
      <div className="ac-grid">
        <section className="ac-card ac-span2"><header><h2>الزيارات — آخر 14 يومًا</h2><button type="button" onClick={() => go('stats')}>التفاصيل</button></header>
          <div className="ac-chart" role="img" aria-label={`الزيارات اليومية، أعلاها ${max}`}>{(s.daily ?? []).map((x) => <div key={x.day} title={`${x.day}: ${x.n}`}><b>{x.n || ''}</b><i style={{ height: `${Math.max(2, Math.round((x.n / max) * 100))}%` }} /><span>{Number(x.day.slice(8))}</span></div>)}</div>
        </section>
        <section className="ac-card"><header><h2>الأكثر زيارة اليوم</h2></header>
          {s.topToday && s.topToday.length ? <table className="ac-table"><tbody>{s.topToday.map((x) => <tr key={x.section}><td>{SEC_NAMES[x.section.replace(/-(en|tr|id|ur)$/, '')] ?? x.section}{/-(en|tr|id|ur)$/.test(x.section) ? ` (${x.section.slice(-2).toUpperCase()})` : ''}</td><td className="nm">{N(x.n)}</td></tr>)}</tbody></table> : <p className="ac-empty">لا زيارات مسجّلة اليوم بعد.</p>}
        </section>
        <section className="ac-card ac-span2"><header><h2>أحدث صفحات الأثر</h2><button type="button" onClick={() => go('athar')}>كل الصفحات</button></header>
          {s.latestAthar && s.latestAthar.length ? <table className="ac-table"><thead><tr><th>الاسم</th><th>الظهور</th><th>الحالة</th><th>التاريخ</th></tr></thead>
            <tbody>{s.latestAthar.map((a) => <tr key={a.slug}><td><a href={`/athar/${a.slug}`} target="_blank" rel="noopener">{a.display_name}</a></td><td><span className={`ac-tag ${a.listed ? 'g' : ''}`}>{a.listed ? 'في الدليل' : 'بالرابط فقط'}</span></td><td><span className={`ac-tag ${a.status === 'active' ? 'g' : 'y'}`}>{a.status === 'active' ? 'نشطة' : 'موقوفة'}</span></td><td className="nm">{dShort(a.created_at)}</td></tr>)}</tbody></table> : <p className="ac-empty">لم تُنشأ صفحات بعد.</p>}
        </section>
        <section className="ac-card"><header><h2>أحدث الحسابات</h2><button type="button" onClick={() => go('users')}>الكل</button></header>
          {s.latestUsers && s.latestUsers.length ? <table className="ac-table"><tbody>{s.latestUsers.map((u) => <tr key={u.email}><td dir="ltr" className="ell">{u.email}</td><td className="nm">{dShort(u.created_at)}</td></tr>)}</tbody></table> : <p className="ac-empty">لا حسابات بعد.</p>}
        </section>
        <section className="ac-card ac-span3"><header><h2>اختصارات</h2></header>
          <div className="ac-quick">
            <button type="button" onClick={() => go('athar')}><Icon name="sadaqah" />صفحات الأثر</button>
            <button type="button" onClick={() => go('rights')}><Icon name="hadith" />الأذونات</button>
            <button type="button" onClick={() => go('review')}><Icon name="names" />أضف مراجعًا شرعيًا</button>
            <button type="button" onClick={() => go('content')}><Icon name="book" />افحص الروابط والتحديثات</button>
            <button type="button" onClick={() => go('security')}><Icon name="shield" />أمان اللوحة</button>
            <a href="/" target="_blank" rel="noopener"><Icon name="home" />افتح الموقع</a>
          </div>
          {s.updates && <p className="ac-foot">آخر فحص لتحديثات IslamHouse: {new Date(s.updates.at).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })} — {s.updates.changes.length ? `${s.updates.changes.length} تغيير` : 'لا تغييرات'}</p>}
        </section>
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const [s, setS] = useState<Sum | null>(null); const [need, setNeed] = useState(false); const [needCode, setNeedCode] = useState(false); const [tab, setTab] = useState<Key>('home'); const [menu, setMenu] = useState(false); const [tick, setTick] = useState(0);
  const [find, setFind] = useState(''); const [q0, setQ0] = useState('');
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
  useEffect(() => { try { const k = location.hash.slice(1) as Key; if (k && TABS[k]) setTab(k); } catch { /* ignore */ } }, []);
  const go = (k: Key) => { setTab(k); setMenu(false); try { history.replaceState(null, '', `#${k}`); } catch { /* ignore */ } window.scrollTo({ top: 0 }); };
  if (need) return <Login onDone={() => void load()} needCode={needCode} />;
  if (!s) return <p className="adm-loading" aria-busy="true">جارٍ التحميل…</p>;
  const titles = Object.fromEntries(REVIEW.flatMap((g) => g.items.map((i) => [i.key, i.title])));
  const sect = SECT.find((x) => x.tabs.includes(tab)) ?? SECT[0];
  const badgeOf = (keys: Key[]) => keys.reduce((a, k) => a + (TABS[k].badge?.(s) ?? 0), 0);
  return (
    <div className={`adm ac${menu ? ' menu-open' : ''}`}>
      <aside className="adm-side" aria-label="أقسام اللوحة">
        <div className="adm-brand"><span className="adm-logo"><Icon name="grid" /></span><div><b>نور لأمي</b><small>لوحة الإدارة</small></div></div>
        <nav className="ac-nav">{SECT.map((x) => { const b = badgeOf(x.tabs); const on = x === sect; return (
          <button key={x.t} type="button" className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} onClick={() => go(x.tabs[0])}><Icon name={x.icon} /><span>{x.t}</span>{b > 0 && <em>{N(b)}</em>}</button>); })}</nav>
        <div className="adm-me">{s.me ? <span dir="ltr" title={s.me}>{s.me}</span> : <small>دخول بالرمز</small>}
          <button type="button" onClick={async () => { await fetch('/api/admin/login', { method: 'DELETE' }); setNeed(true); setS(null); }}>خروج</button></div>
      </aside>
      <div className="adm-main">
        <header className="ac-top">
          <button type="button" className="adm-burger" onClick={() => setMenu(!menu)} aria-label="القائمة" aria-expanded={menu}>☰</button>
          <form role="search" onSubmit={(e) => { e.preventDefault(); setQ0(find.trim()); setTick((t) => t + 1); go('athar'); }}><svg viewBox="0 0 24 24" className="ico" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M20 20l-4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="ابحث عن صفحة أثر بالاسم أو كود الرابط" aria-label="ابحث عن صفحة أثر" /></form>
          <button type="button" className="ac-btn" onClick={() => { void load(); setTick((t) => t + 1); }}>تحديث</button>
          <a className="ac-btn" href="/" target="_blank" rel="noopener">الموقع ↗</a>
        </header>
        <div className="ac-head">
          <div><p className="ac-crumb">{sect.t}{sect.tabs.length > 1 ? ` / ${TABS[tab].t}` : ''}</p><h1>{TABS[tab].t}</h1><p className="ac-desc">{TABS[tab].d}</p></div>
        </div>
        {sect.tabs.length > 1 && <div className="ac-tabs" role="tablist">{sect.tabs.map((k) => { const b = TABS[k].badge?.(s) ?? 0; return <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => go(k)}>{TABS[k].t}{b > 0 && <em>{N(b)}</em>}</button>; })}</div>}
        <div className="adm-body" key={`${tab}-${tick}`}>
          {tab === 'home' && <Home s={s} go={go} />}
          {tab === 'stats' && <AdminStats />}
          {tab === 'radio' && <AdminRadio />}
          {tab === 'athar' && <AdminAthar q0={q0} onChange={() => void load()} />}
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
