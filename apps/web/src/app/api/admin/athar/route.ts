import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/admin';
import { allPages, modAction, modQueue, type AdminFilter } from '@/lib/athar-store';
import { cleanQuery } from '@/lib/athar';

export const dynamic = 'force-dynamic';
const deny = () => NextResponse.json({ error: 'غير مسموح.' }, { status: 401 });
export async function GET(req: Request) {
  if (!(await isAdmin(req))) return deny();
  const u = new URL(req.url).searchParams; const queue = await modQueue();
  // The moderation queue plus every page (names, links, owner, activity) for the owner of the site.
  const list = await allPages(cleanQuery(u.get('q')), (u.get('f') ?? 'all') as AdminFilter, Math.max(0, Number(u.get('page')) || 0));
  return NextResponse.json({ ...queue, list }, { headers: { 'cache-control': 'no-store' } });
}
export async function POST(req: Request) {
  if (!(await isAdmin(req)) || !sameOrigin(req)) return deny();
  let b: { id?: unknown; action?: unknown } = {}; try { b = await req.json(); } catch { /* empty */ }
  const id = Number(b.id); const action = b.action;
  if (!Number.isInteger(id) || !['approve', 'remove', 'dismiss', 'freeze', 'feature', 'unfeature'].includes(action as string)) return NextResponse.json({ error: 'طلب غير صالح.' }, { status: 400 });
  return (await modAction(id, action as 'approve' | 'remove' | 'dismiss' | 'freeze' | 'feature' | 'unfeature')) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'غير موجود.' }, { status: 404 });
}
