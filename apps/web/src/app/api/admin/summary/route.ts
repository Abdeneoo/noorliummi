import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
/** Counts for the admin sidebar badges and the «needs attention» panel. Every query is independent: one missing table never breaks the rest. */
export async function GET(req: Request) {
  if (!(await isAdmin(req))) return NextResponse.json({ error: 'غير مسموح.' }, { status: 401 });
  const one = async (sql: string) => db().query(sql).then((r) => Number(Object.values(r.rows[0] ?? { v: 0 })[0] ?? 0)).catch(() => 0);
  const [textReports, atharReports, atharFrozen, volunteersNew, reviewNotes, reviewers, users, usersWeek, athar, visitsToday, visitsWeek, visitsPrevWeek] = await Promise.all([
    one("SELECT count(*) FROM text_reports WHERE status = 'open'"),
    one("SELECT count(*) FROM content_reports WHERE status = 'open'"),
    one("SELECT count(*) FROM memorial_pages WHERE status = 'frozen'"),
    one("SELECT count(*) FROM translation_volunteers WHERE status = 'new'"),
    one("SELECT count(*) FROM review_marks WHERE verdict = 'note'"),
    one('SELECT count(*) FROM reviewers WHERE active'),
    one('SELECT count(*) FROM users'),
    one("SELECT count(*) FROM users WHERE created_at > now() - interval '7 days'"),
    one("SELECT count(*) FROM memorial_pages WHERE status = 'active'"),
    one("SELECT coalesce(sum(views), 0) FROM page_stats WHERE section = '_visit' AND day = current_date"),
    one("SELECT coalesce(sum(views), 0) FROM page_stats WHERE section = '_visit' AND day > current_date - 7"),
    one("SELECT coalesce(sum(views), 0) FROM page_stats WHERE section = '_visit' AND day <= current_date - 7 AND day > current_date - 14"),
  ]);
  const updates = await db().query<{ value: string }>("SELECT value FROM site_settings WHERE key = 'ih.updates'").then((r) => (r.rows[0] ? JSON.parse(r.rows[0].value) : null)).catch(() => null);
  const me = await currentUser(req);
  return NextResponse.json({ textReports, atharReports, atharFrozen, volunteersNew, reviewNotes, reviewers, users, usersWeek, athar, visitsToday, visitsWeek, visitsPrevWeek, updates, me: me?.email ?? null }, { headers: { 'cache-control': 'no-store' } });
}
