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
  const rows = async <T,>(sql: string): Promise<T[]> => db().query(sql).then((r) => r.rows as T[]).catch(() => []);
  const daily = await rows<{ day: string; n: number }>("SELECT to_char(d, 'YYYY-MM-DD') AS day, coalesce((SELECT sum(views) FROM page_stats s WHERE s.section = '_visit' AND s.day = d), 0)::int AS n FROM generate_series(current_date - 13, current_date, interval '1 day') AS d ORDER BY d");
  const latestAthar = await rows<{ slug: string; display_name: string; created_at: string; listed: boolean; status: string }>("SELECT slug, display_name, created_at::text, visibility = 'listed' AS listed, status FROM memorial_pages WHERE status <> 'removed' ORDER BY created_at DESC LIMIT 6");
  const latestUsers = await rows<{ email: string; created_at: string }>('SELECT email, created_at::text FROM users ORDER BY created_at DESC LIMIT 6');
  const topToday = await rows<{ section: string; n: number }>("SELECT section, sum(views)::int AS n FROM page_stats WHERE day = current_date AND section NOT LIKE '\\_%' GROUP BY section ORDER BY n DESC LIMIT 6");
  const atharAll = await one("SELECT count(*) FROM memorial_pages WHERE status <> 'removed'");
  const atharWeek = await one("SELECT count(*) FROM memorial_pages WHERE status <> 'removed' AND created_at > now() - interval '7 days'");
  const atharActs = await one('SELECT coalesce(sum(n), 0) FROM athar_activity');
  const atharPhotos = await one("SELECT count(*) FROM memorial_pages WHERE photo_status = 'pending' AND status <> 'removed'");
  const me = await currentUser(req);
  return NextResponse.json({ textReports, atharReports, atharFrozen, volunteersNew, reviewNotes, reviewers, users, usersWeek, athar, visitsToday, visitsWeek, visitsPrevWeek, updates, daily, latestAthar, atharAll, atharWeek, atharActs, atharPhotos, latestUsers, topToday, me: me?.email ?? null }, { headers: { 'cache-control': 'no-store' } });
}
