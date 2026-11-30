import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/admin';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
const deny = () => NextResponse.json({ error: 'غير مسموح.' }, { status: 401 });
export async function GET(req: Request) { if (!(await isAdmin(req))) return deny(); const r = await db().query('SELECT id, name, show_name, contact, native, langs, role, note, status, created_at FROM translation_volunteers ORDER BY id DESC LIMIT 500'); return NextResponse.json({ items: r.rows }, { headers: { 'cache-control': 'no-store' } }); }
export async function POST(req: Request) {
  if (!(await isAdmin(req)) || !sameOrigin(req)) return deny();
  const b = await req.json().catch(() => ({})) as { id?: number; status?: string };
  if (!b.id || !['new', 'contacted', 'active', 'declined'].includes(String(b.status))) return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  await db().query('UPDATE translation_volunteers SET status = $2 WHERE id = $1', [b.id, b.status]); return NextResponse.json({ ok: true });
}
