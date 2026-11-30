import { NextResponse } from 'next/server';
import { adminCookie, adminEnabled, COOKIE, endAdminSession, openAdminSession, tokenOk } from '@/lib/admin';
import { db, rateLimitedDb } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { matchStep } from '@/lib/totp';

export const dynamic = 'force-dynamic';
/** Second step, when the owner has switched it on: a 6-digit code from the authenticator app. Each code works once. */
async function secondStep(code: unknown): Promise<'off' | 'ok' | 'need' | 'bad'> {
  const r = await db().query<{ secret: string; last_step: string }>('SELECT secret, last_step FROM admin_totp WHERE id = 1 AND confirmed').catch(() => null);
  const row = r?.rows[0]; if (!row) return 'off';
  if (code === undefined || code === null || code === '') return 'need';
  const step = matchStep(row.secret, String(code)); if (!step || step <= Number(row.last_step)) return 'bad';
  await db().query('UPDATE admin_totp SET last_step = $1 WHERE id = 1', [step]);
  return 'ok';
}
export async function POST(req: Request) {
  if (!adminEnabled()) return NextResponse.json({ error: 'لوحة المراجعة غير مفعّلة على هذا الخادم.' }, { status: 503 });
  let body: { token?: string; mode?: string; code?: string } = {}; try { body = await req.json(); } catch { /* empty */ }
  const user = await currentUser(req);
  // 1) Signed in with an admin account: no token needed.
  if (body.mode === 'account') {
    if (await rateLimitedDb(req, 'admin-account', 60, 15 * 60_000)) return NextResponse.json({ error: 'محاولات كثيرة.' }, { status: 429 });
    const ok = user ? await db().query('SELECT 1 FROM users WHERE id = $1 AND is_admin', [user.id]).then((r) => !!r.rowCount).catch(() => false) : false;
    if (!ok) return NextResponse.json({ error: user ? 'هذا الحساب ليس حساب إدارة.' : 'سجّل دخولك بحسابك أولًا.' }, { status: 401 });
  } else {
    // 2) The server token; when entered while signed in, the account becomes an admin account for next time.
    if (await rateLimitedDb(req, 'admin-login', 5, 15 * 60_000)) return NextResponse.json({ error: 'محاولات كثيرة. انتظر ربع ساعة.' }, { status: 429 });
    const token = String(body.token ?? '').trim();
    if (!tokenOk(token)) return NextResponse.json({ error: 'رمز غير صحيح.' }, { status: 401 });
  }
  const step = await secondStep(body.code);
  if (step === 'need') return NextResponse.json({ error: 'اكتب كود التحقق من تطبيق المصادقة.', totp: true }, { status: 401 });
  if (step === 'bad') { await rateLimitedDb(req, 'admin-totp', 6, 15 * 60_000); return NextResponse.json({ error: 'كود التحقق غير صحيح أو استُخدم من قبل.', totp: true }, { status: 401 }); }
  if (body.mode !== 'account' && user) await db().query('UPDATE users SET is_admin = true WHERE id = $1', [user.id]).catch(() => {});
  const res = NextResponse.json({ ok: true, linked: !!user });
  res.cookies.set(adminCookie(await openAdminSession()));
  return res;
}
/** Sign out of the admin area; ?all=1 ends every admin session on every device. */
export async function DELETE(req: Request) {
  await endAdminSession(req, new URL(req.url).searchParams.get('all') === '1').catch(() => {});
  const res = NextResponse.json({ ok: true }); res.cookies.set(COOKIE, '', { path: '/', maxAge: 0 }); return res;
}
