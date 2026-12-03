import 'server-only';
import { db } from './db';
import { FREEZE_AT, hashToken, newSlug, newToken, type AtharInput, type AtharItem } from './athar';

export interface AtharPage { id: number; slug: string; display_name: string; dedication: string; dua_text: string; status: 'active' | 'frozen'; listed: boolean; featured: boolean; layout: string; photo_status: 'none' | 'pending' | 'approved'; photo_v: number; items: AtharItem[]; gender: 'm' | 'f' | 'pl'; relation: string; died_on: string | null; audio_set: string }

export async function createPage(v: AtharInput, ownerId: number | null = null): Promise<{ slug: string; token: string }> {
  const token = newToken(); const c = await db().connect();
  try {
    await c.query('BEGIN');
    for (let attempt = 0; ; attempt++) {
      const slug = newSlug();
      const r = await c.query<{ id: string }>(
        'INSERT INTO memorial_pages (slug, display_name, dedication, dua_text, edit_token_hash, visibility, owner_id, gender, relation, died_on, audio_set, layout) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (slug) DO NOTHING RETURNING id',
        [slug, v.display_name, v.dedication, v.dua_text, hashToken(token), v.listed ? 'listed' : 'unlisted', ownerId, v.gender, v.relation, v.died_on, v.audio_set, v.layout]);
      if (r.rowCount) { await writeItems(c, Number(r.rows[0].id), v.items); await c.query('COMMIT'); return { slug, token }; }
      if (attempt > 4) throw new Error('slug collision');
    }
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}

async function writeItems(c: { query: (q: string, p: unknown[]) => Promise<unknown> }, id: number, items: AtharItem[]) {
  await c.query('DELETE FROM memorial_page_content WHERE page_id = $1', [id]);
  for (const [i, it] of items.entries()) await c.query('INSERT INTO memorial_page_content (page_id, kind, ref, sort) VALUES ($1,$2,$3,$4)', [id, it.kind, it.ref, i]);
}

export async function getPage(slug: string): Promise<AtharPage | null> {
  const r = await db().query("SELECT id, slug, display_name, dedication, dua_text, status, visibility = 'listed' AS listed, featured, gender, relation, died_on::text, audio_set, layout, photo_status, photo_v FROM memorial_pages WHERE slug = $1 AND status <> 'removed'", [slug]);
  if (!r.rowCount) return null;
  const p = r.rows[0];
  const items = await db().query<AtharItem>('SELECT kind, ref FROM memorial_page_content WHERE page_id = $1 ORDER BY sort', [p.id]);
  return { ...p, id: Number(p.id), items: items.rows };
}

/** Owner actions need the edit token; returns false if slug/token do not match. */
export async function updatePage(slug: string, token: string, v: AtharInput, ownerId: number | null = null): Promise<boolean> {
  const c = await db().connect();
  try {
    await c.query('BEGIN');
    const r = await c.query<{ id: string }>("UPDATE memorial_pages SET display_name=$3, dedication=$4, dua_text=$5, visibility=$6, gender=$8, relation=$9, died_on=$10, audio_set=$11, layout=$12, updated_at=now() WHERE slug=$1 AND (edit_token_hash=$2 OR (owner_id IS NOT NULL AND owner_id=$7)) AND status <> 'removed' RETURNING id",
      [slug, hashToken(token), v.display_name, v.dedication, v.dua_text, v.listed ? 'listed' : 'unlisted', ownerId, v.gender, v.relation, v.died_on, v.audio_set, v.layout]);
    if (!r.rowCount) { await c.query('ROLLBACK'); return false; }
    await writeItems(c, Number(r.rows[0].id), v.items); await c.query('COMMIT'); return true;
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}

/** Deletion clears the text immediately (privacy) and hides the page. */
export async function deletePage(slug: string, token: string, ownerId: number | null = null): Promise<boolean> {
  const r = await db().query("UPDATE memorial_pages SET status='removed', display_name='-', dedication='', dua_text='', owner_id=NULL, deleted_at=now(), updated_at=now() WHERE slug=$1 AND (edit_token_hash=$2 OR (owner_id IS NOT NULL AND owner_id=$3)) AND status <> 'removed' RETURNING id", [slug, hashToken(token), ownerId]);
  if (r.rowCount) await db().query('DELETE FROM memorial_page_content WHERE page_id = $1', [r.rows[0].id]);
  return !!r.rowCount;
}

/** A report is recorded; after FREEZE_AT reports the page is frozen until a human reviews it. */
export async function reportPage(slug: string, reason: string): Promise<boolean> {
  const r = await db().query<{ id: string }>(
    "UPDATE memorial_pages SET report_count = report_count + 1, status = CASE WHEN report_count + 1 >= $2 THEN 'frozen' ELSE status END WHERE slug=$1 AND status <> 'removed' RETURNING id", [slug, FREEZE_AT]);
  if (!r.rowCount) return false;
  await db().query("INSERT INTO content_reports (target_type, target_id, reason) VALUES ('memorial_page', $1, $2)", [r.rows[0].id, reason]);
  return true;
}

// ---- Moderation (admin only; routes check the admin cookie before calling these) ----
export interface ModRow { id: number; slug: string; display_name: string; dedication: string; dua_text: string; status: string; report_count: number; created_at: string; reasons: string[] }
export async function modQueue(): Promise<{ rows: ModRow[]; counts: Record<string, number>; openReports: number }> {
  const rows = await db().query<ModRow>(`
    SELECT p.id, p.slug, p.display_name, p.dedication, p.dua_text, p.status, p.report_count, p.created_at::text,
           COALESCE(array_agg(r.reason ORDER BY r.created_at DESC) FILTER (WHERE r.id IS NOT NULL), '{}') AS reasons
    FROM memorial_pages p
    LEFT JOIN content_reports r ON r.target_type = 'memorial_page' AND r.target_id = p.id AND r.status = 'open'
    WHERE p.status = 'frozen' OR r.id IS NOT NULL
    GROUP BY p.id ORDER BY (p.status = 'frozen') DESC, p.report_count DESC, p.id DESC LIMIT 200`);
  const c = await db().query<{ status: string; n: string }>('SELECT status, count(*)::text AS n FROM memorial_pages GROUP BY status');
  const o = await db().query<{ n: string }>("SELECT count(*)::text AS n FROM content_reports WHERE status = 'open'");
  return { rows: rows.rows.map((r) => ({ ...r, id: Number(r.id) })), counts: Object.fromEntries(c.rows.map((x) => [x.status, Number(x.n)])), openReports: Number(o.rows[0].n) };
}
export type ModAct = 'approve' | 'remove' | 'dismiss' | 'freeze' | 'feature' | 'unfeature' | 'photo_ok' | 'photo_no';
/** approve: reactivate and clear reports · remove: hide and erase text · dismiss: close reports, keep status */
export async function modAction(id: number, action: ModAct): Promise<boolean> {
  const c = await db().connect();
  try {
    await c.query('BEGIN');
    let r;
    if (action === 'approve') r = await c.query("UPDATE memorial_pages SET status='active', report_count=0, updated_at=now() WHERE id=$1 AND status<>'removed'", [id]);
    else if (action === 'remove') {
      r = await c.query("UPDATE memorial_pages SET status='removed', display_name='-', dedication='', dua_text='', deleted_at=now(), updated_at=now() WHERE id=$1 AND status<>'removed'", [id]);
      await c.query('DELETE FROM memorial_page_content WHERE page_id=$1', [id]);
    } else if (action === 'feature' || action === 'unfeature') {
      // A featured page is pinned first in the directory and suggested on other pages; it does not touch the page's text.
      r = await c.query("UPDATE memorial_pages SET featured=$2 WHERE id=$1 AND status<>'removed'", [id, action === 'feature']);
      await c.query('COMMIT'); return !!r.rowCount;
    } else if (action === 'photo_ok' || action === 'photo_no') {
      // The photo is shown to visitors only after this approval; a refusal clears it (the file is removed by the caller).
      r = await c.query("UPDATE memorial_pages SET photo_status=$2 WHERE id=$1 AND photo_status='pending'", [id, action === 'photo_ok' ? 'approved' : 'none']);
      await c.query('COMMIT'); return !!r.rowCount;
    } else if (action === 'freeze') {
      // Stops the page from showing without erasing anything; «approve» brings it back.
      r = await c.query("UPDATE memorial_pages SET status='frozen', updated_at=now() WHERE id=$1 AND status='active'", [id]);
      await c.query('COMMIT'); return !!r.rowCount;
    } else r = await c.query('SELECT 1 FROM memorial_pages WHERE id=$1', [id]);
    await c.query("UPDATE content_reports SET status='closed' WHERE target_type='memorial_page' AND target_id=$1 AND status='open'", [id]);
    await c.query('COMMIT');
    return !!r.rowCount;
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}

export interface ListedPage { slug: string; display_name: string; dedication: string; created_at: string; featured: boolean; relation: string }
/** Public directory: only pages whose creator chose to list them, active, newest first; search by name. */
export async function listPages(q: string, page = 0): Promise<{ rows: ListedPage[]; more: boolean }> {
  const per = 30;
  const r = await db().query<ListedPage>(
    `SELECT slug, display_name, left(dedication, 140) AS dedication, created_at, featured, relation FROM memorial_pages
     WHERE (visibility = 'listed' OR featured) AND status = 'active' AND ($1 = '' OR display_name ILIKE '%' || $1 || '%')
     ORDER BY featured DESC, created_at DESC LIMIT $2 OFFSET $3`, [q, per + 1, page * per]);
  return { rows: r.rows.slice(0, per), more: r.rows.length > per };
}

/** Featured pages (marked by the site owner), suggested on other athar pages. */
export async function featuredPages(except = ''): Promise<{ slug: string; display_name: string; relation: string }[]> {
  const r = await db().query("SELECT slug, display_name, relation FROM memorial_pages WHERE featured AND status = 'active' AND slug <> $1 ORDER BY created_at LIMIT 6", [except]);
  return r.rows;
}
/** Pages owned by an account. */
export async function ownedPages(ownerId: number): Promise<{ slug: string; display_name: string; listed: boolean; status: string }[]> {
  const r = await db().query("SELECT slug, display_name, visibility = 'listed' AS listed, status FROM memorial_pages WHERE owner_id = $1 AND status <> 'removed' ORDER BY created_at DESC", [ownerId]);
  return r.rows;
}
/** Links pages to an account when the caller proves ownership with each page's edit token. */
export async function claimPages(ownerId: number, pairs: { slug: string; token: string }[]): Promise<number> {
  let n = 0;
  for (const p of pairs.slice(0, 50)) {
    const r = await db().query("UPDATE memorial_pages SET owner_id = $1 WHERE slug = $2 AND edit_token_hash = $3 AND status <> 'removed' AND (owner_id IS NULL OR owner_id = $1)", [ownerId, p.slug, hashToken(p.token)]);
    n += r.rowCount ?? 0;
  }
  return n;
}
export async function isOwner(slug: string, ownerId: number): Promise<boolean> {
  const r = await db().query("SELECT 1 FROM memorial_pages WHERE slug = $1 AND owner_id = $2 AND status <> 'removed'", [slug, ownerId]);
  return !!r.rowCount;
}

export type ActivityKind = 'dua' | 'read' | 'tasbeeh';
/** «قنديل النور»: counts of prayers, readings and tasbeeh rounds made from an athar page. */
export async function getActivity(slug: string): Promise<Record<ActivityKind, number>> {
  const r = await db().query<{ kind: ActivityKind; n: string }>("SELECT a.kind, a.n FROM athar_activity a JOIN memorial_pages p ON p.id = a.page_id WHERE p.slug = $1", [slug]);
  const out = { dua: 0, read: 0, tasbeeh: 0 };
  for (const row of r.rows) out[row.kind] = Number(row.n);
  return out;
}
export async function addActivity(slug: string, kind: ActivityKind): Promise<boolean> {
  const r = await db().query(
    `INSERT INTO athar_activity (page_id, kind, n) SELECT id, $2, 1 FROM memorial_pages WHERE slug = $1 AND status = 'active'
     ON CONFLICT (page_id, kind) DO UPDATE SET n = athar_activity.n + 1`, [slug, kind]);
  return (r.rowCount ?? 0) > 0;
}

// ---- Every page, for the owner of the site (admin only) ----
export interface AdminPageRow { id: number; slug: string; display_name: string; relation: string; dedication: string; status: string; listed: boolean; featured: boolean; photo_status: string; photo_v: number; report_count: number; created_at: string; updated_at: string; owner: string | null; items: number; dua: number; read: number; tasbeeh: number }
export type AdminFilter = 'all' | 'active' | 'frozen' | 'listed' | 'unlisted' | 'reported' | 'removed' | 'photos';
/** All athar pages with their link, owner account (if any) and activity counts; search by name or link code. Removed pages hold no text and are shown only on request. */
export async function allPages(q: string, f: AdminFilter, page = 0): Promise<{ rows: AdminPageRow[]; total: number; more: boolean }> {
  const per = 50;
  const where = {
    all: "p.status <> 'removed'", active: "p.status = 'active'", frozen: "p.status = 'frozen'", removed: "p.status = 'removed'",
    listed: "p.status <> 'removed' AND p.visibility = 'listed'", unlisted: "p.status <> 'removed' AND p.visibility <> 'listed'", reported: "p.status <> 'removed' AND p.report_count > 0", photos: "p.status <> 'removed' AND p.photo_status = 'pending'",
  }[f] ?? "p.status <> 'removed'";
  const cond = `${where} AND ($1 = '' OR p.display_name ILIKE '%' || $1 || '%' OR p.slug = lower($1))`;
  const r = await db().query<AdminPageRow>(
    `SELECT p.id, p.slug, p.display_name, p.relation, left(p.dedication, 160) AS dedication, p.status, p.visibility = 'listed' AS listed, p.featured, p.photo_status, p.photo_v, p.report_count, p.created_at::text, p.updated_at::text, u.email AS owner,
            (SELECT count(*) FROM memorial_page_content c WHERE c.page_id = p.id)::int AS items,
            COALESCE((SELECT n FROM athar_activity a WHERE a.page_id = p.id AND a.kind = 'dua'), 0)::int AS dua,
            COALESCE((SELECT n FROM athar_activity a WHERE a.page_id = p.id AND a.kind = 'read'), 0)::int AS read,
            COALESCE((SELECT n FROM athar_activity a WHERE a.page_id = p.id AND a.kind = 'tasbeeh'), 0)::int AS tasbeeh
     FROM memorial_pages p LEFT JOIN users u ON u.id = p.owner_id WHERE ${cond} ORDER BY p.featured DESC, p.created_at DESC LIMIT $2 OFFSET $3`, [q, per + 1, page * per]);
  const t = await db().query<{ n: string }>(`SELECT count(*)::text AS n FROM memorial_pages p WHERE ${cond}`, [q]);
  return { rows: r.rows.slice(0, per).map((x) => ({ ...x, id: Number(x.id) })), total: Number(t.rows[0].n), more: r.rows.length > per };
}

// ---- Photo (optional; visible to visitors only after the site owner approves it) ----
/** The page id if the caller may edit the page: by its edit token, or as the signed-in account that owns it. */
export async function editablePageId(slug: string, token: string, ownerId: number | null): Promise<number | null> {
  const r = await db().query<{ id: string }>("SELECT id FROM memorial_pages WHERE slug=$1 AND status <> 'removed' AND (edit_token_hash=$2 OR (owner_id IS NOT NULL AND owner_id = $3))", [slug, hashToken(token), ownerId]);
  return r.rowCount ? Number(r.rows[0].id) : null;
}
export async function setPhotoStatus(id: number, status: 'none' | 'pending'): Promise<void> {
  await db().query('UPDATE memorial_pages SET photo_status=$2, photo_v = photo_v + 1 WHERE id=$1', [id, status]);
}
export async function photoInfo(slug: string): Promise<{ id: number; photo_status: string; status: string } | null> {
  const r = await db().query<{ id: string; photo_status: string; status: string }>('SELECT id, photo_status, status FROM memorial_pages WHERE slug=$1', [slug]);
  return r.rowCount ? { ...r.rows[0], id: Number(r.rows[0].id) } : null;
}
export async function slugOfId(id: number): Promise<string | null> { const r = await db().query<{ slug: string }>('SELECT slug FROM memorial_pages WHERE id=$1', [id]); return r.rows[0]?.slug ?? null; }
