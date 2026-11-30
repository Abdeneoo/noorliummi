import { NextResponse } from 'next/server';
import { sameSite, sessionCookie, useVerifyToken } from '@/lib/auth';
import { rateLimitedDb } from '@/lib/db';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  if (!sameSite(req)) return NextResponse.json({ error: 'طلب غير صالح.' }, { status: 400 });
  if (await rateLimitedDb(req, 'verify', 20, 3600_000)) return NextResponse.json({ error: 'محاولات كثيرة. حاول بعد ساعة.' }, { status: 429 });
  let b: { token?: unknown } = {}; try { b = await req.json(); } catch { /* empty */ }
  const r = await useVerifyToken(typeof b.token === 'string' ? b.token : '');
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ ok: true }, { headers: { 'set-cookie': sessionCookie(r.session) } });
}
