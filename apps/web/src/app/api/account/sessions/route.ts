import { NextResponse } from 'next/server';
import { currentUser, endOtherSessions, sameSite } from '@/lib/auth';
export const dynamic = 'force-dynamic';
/** «تسجيل الخروج من كل الأجهزة الأخرى»: ends every other session of this account; this device stays signed in. */
export async function DELETE(req: Request) {
  if (!sameSite(req)) return NextResponse.json({ error: 'طلب غير صالح.' }, { status: 400 });
  const u = await currentUser(req); if (!u) return NextResponse.json({ error: 'سجّل دخولك أولًا.' }, { status: 401 });
  return NextResponse.json({ ok: true, ended: await endOtherSessions(req, u) });
}
