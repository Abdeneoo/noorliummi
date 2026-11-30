import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/admin';
import { db, rateLimitedDb } from '@/lib/db';
import { matchStep, newSecret, otpauth } from '@/lib/totp';
export const dynamic = 'force-dynamic';
const deny = () => NextResponse.json({ error: 'غير مسموح.' }, { status: 401 });
/** Two-step sign-in for the admin area. The secret is created on the server and shown once, on the admin's own screen. */
export async function GET(req: Request) {
  if (!(await isAdmin(req))) return deny();
  const r = await db().query<{ confirmed: boolean }>('SELECT confirmed FROM admin_totp WHERE id = 1');
  return NextResponse.json({ on: !!r.rows[0]?.confirmed }, { headers: { 'cache-control': 'no-store' } });
}
export async function POST(req: Request) {
  if (!(await isAdmin(req)) || !sameOrigin(req)) return deny();
  if (await rateLimitedDb(req, 'admin-totp', 12, 15 * 60_000)) return NextResponse.json({ error: 'محاولات كثيرة.' }, { status: 429 });
  let b: { action?: string; code?: string } = {}; try { b = await req.json(); } catch { /* empty */ }
  const cur = (await db().query<{ secret: string; confirmed: boolean }>('SELECT secret, confirmed FROM admin_totp WHERE id = 1')).rows[0];
  if (b.action === 'start') {
    if (cur?.confirmed) return NextResponse.json({ error: 'التحقق بخطوتين مفعّل بالفعل.' }, { status: 400 });
    const secret = newSecret();
    await db().query('INSERT INTO admin_totp (id, secret, confirmed) VALUES (1, $1, false) ON CONFLICT (id) DO UPDATE SET secret = EXCLUDED.secret, confirmed = false, last_step = 0, created_at = now()', [secret]);
    return NextResponse.json({ secret, uri: otpauth(secret, 'admin') }, { headers: { 'cache-control': 'no-store' } });
  }
  if (b.action === 'confirm') {
    if (!cur || cur.confirmed) return NextResponse.json({ error: 'ابدأ الإعداد أولًا.' }, { status: 400 });
    const step = matchStep(cur.secret, String(b.code ?? '')); if (!step) return NextResponse.json({ error: 'الكود غير صحيح. تأكد من ساعة هاتفك وحاول بالكود التالي.' }, { status: 400 });
    await db().query('UPDATE admin_totp SET confirmed = true, last_step = $1 WHERE id = 1', [step]);
    return NextResponse.json({ ok: true });
  }
  if (b.action === 'off') {
    if (!cur?.confirmed) { await db().query('DELETE FROM admin_totp WHERE id = 1'); return NextResponse.json({ ok: true }); }
    const step = matchStep(cur.secret, String(b.code ?? '')); if (!step) return NextResponse.json({ error: 'اكتب كودًا صحيحًا من التطبيق لإيقاف التحقق بخطوتين.' }, { status: 400 });
    await db().query('DELETE FROM admin_totp WHERE id = 1');
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: 'طلب غير معروف.' }, { status: 400 });
}
