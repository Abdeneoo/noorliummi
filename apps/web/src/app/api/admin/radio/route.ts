import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/admin';
import { db } from '@/lib/db';
import { checkSome, ensureRadioSeed, libraries, resetRadioCache } from '@/lib/radio';
export const dynamic = 'force-dynamic';
const deny = () => NextResponse.json({ error: 'غير مسموح.' }, { status: 401 });
const bad = (m = 'طلب غير صالح.') => NextResponse.json({ error: m }, { status: 400 });
const ORDERS = ['sequence', 'shuffle', 'interleave', 'reverse']; const CATS = ['main', 'quran', 'reciter', 'adhkar', 'learning', 'language', 'official'];
const STATUS = ['active', 'paused', 'pending_permission', 'rejected']; const RIGHTS = ['verified', 'open', 'embed_only', 'link_only', 'pending', 'restricted', 'rejected'];
const srcOk = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 60 && v.every((x) => typeof x === 'string' && /^[a-z0-9:*#-]{2,60}$/.test(x));
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
/** Admin: stations, schedule, rights register, link health and anonymous listening counts. */
export async function GET(req: Request) {
  if (!(await isAdmin(req))) return deny(); await ensureRadioSeed(); const d = db();
  const [st, sc, ri, ch, li] = await Promise.all([
    d.query('SELECT id::int, slug, title_ar, title_en, about_ar, category, lang, kind, external_url, sources, play_order, tz, status, rights_status, rights_note, sort, featured, updated_at FROM radio_stations ORDER BY sort, id'),
    d.query('SELECT id::int, station_id::int, title_ar, days, start_min, end_min, sources, play_order, active FROM radio_schedule ORDER BY station_id, start_min'),
    d.query('SELECT * FROM radio_rights ORDER BY key'),
    d.query("SELECT count(*)::int AS total, count(*) FILTER (WHERE ok)::int AS ok, count(*) FILTER (WHERE fails >= 3)::int AS off, max(checked_at) AS last, max(last_ok) AS last_ok, avg(ms) FILTER (WHERE ok)::int AS ms FROM radio_checks"),
    d.query("SELECT station, sum(n)::int AS n, sum(n) FILTER (WHERE day > current_date - 7)::int AS w FROM radio_listens WHERE day > current_date - 30 GROUP BY station"),
  ]);
  const libs = Object.entries(libraries()).map(([k, v]) => ({ key: k, title: v.title, rights: v.rights, tracks: v.tracks.length, hours: Math.round(v.tracks.reduce((a, t) => a + t.d, 0) / 360) / 10 }));
  const broken = await d.query('SELECT url, http, fails, checked_at FROM radio_checks WHERE NOT ok ORDER BY fails DESC, checked_at DESC LIMIT 30');
  return NextResponse.json({ stations: st.rows, schedule: sc.rows, rights: ri.rows, checks: ch.rows[0], broken: broken.rows, listens: li.rows, libraries: libs }, { headers: { 'cache-control': 'no-store' } });
}
export async function POST(req: Request) {
  if (!(await isAdmin(req)) || !sameOrigin(req)) return deny();
  let b: Record<string, unknown> = {}; try { b = await req.json(); } catch { return bad(); }
  const d = db(); await ensureRadioSeed();
  switch (b.action) {
    case 'station': {
      const id = Number(b.id) || 0; const slug = str(b.slug, 40).toLowerCase();
      if (!/^[a-z0-9-]{2,40}$/.test(slug) || str(b.title_ar, 80).length < 2 || !CATS.includes(String(b.category)) || !ORDERS.includes(String(b.play_order)) || !STATUS.includes(String(b.status)) || !RIGHTS.includes(String(b.rights_status)) || !srcOk(b.sources ?? [])) return bad('تحقّق من الحقول: الرابط المختصر والاسم والتصنيف والمصادر.');
      const ext = str(b.external_url, 300); if (ext && !/^(https:\/\/|\/[a-z0-9/-]+$)/.test(ext)) return bad('رابط المنصة الرسمية يجب أن يبدأ بـ https://');
      const vals = [slug, str(b.title_ar, 80), str(b.title_en, 80), str(b.about_ar, 400), b.category, str(b.lang, 5) || 'ar', ext.startsWith('https://') ? 'external' : 'virtual', ext, JSON.stringify(b.sources ?? []), b.play_order, str(b.tz, 40) || 'Asia/Riyadh', b.status, b.rights_status, str(b.rights_note, 1000), Number(b.sort) || 100, !!b.featured];
      try {
        if (id) await d.query('UPDATE radio_stations SET slug=$1, title_ar=$2, title_en=$3, about_ar=$4, category=$5, lang=$6, kind=$7, external_url=$8, sources=$9, play_order=$10, tz=$11, status=$12, rights_status=$13, rights_note=$14, sort=$15, featured=$16, updated_at=now() WHERE id=$17', [...vals, id]);
        else await d.query('INSERT INTO radio_stations (slug, title_ar, title_en, about_ar, category, lang, kind, external_url, sources, play_order, tz, status, rights_status, rights_note, sort, featured) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)', vals);
      } catch { return bad('الرابط المختصر مستخدم لمحطة أخرى.'); }
      break;
    }
    case 'status': if (!STATUS.includes(String(b.status))) return bad(); await d.query('UPDATE radio_stations SET status=$2, updated_at=now() WHERE id=$1', [Number(b.id), b.status]); break;
    case 'sort': for (const [i, id] of (Array.isArray(b.ids) ? b.ids : []).entries()) await d.query('UPDATE radio_stations SET sort=$2 WHERE id=$1', [Number(id), (i + 1) * 10]); break;
    case 'block': {
      const id = Number(b.id) || 0; const days = Array.isArray(b.days) ? (b.days as unknown[]).map(Number).filter((x) => x >= 0 && x <= 6) : [];
      const s = Number(b.start_min), e = Number(b.end_min);
      if (!days.length || !(s >= 0 && e > s && e <= 1440) || str(b.title_ar, 80).length < 2 || !srcOk(b.sources) || !ORDERS.includes(String(b.play_order))) return bad('تحقّق من الأيام والوقت والمصادر.');
      if (id) await d.query('UPDATE radio_schedule SET title_ar=$2, days=$3, start_min=$4, end_min=$5, sources=$6, play_order=$7, active=$8 WHERE id=$1', [id, str(b.title_ar, 80), days, s, e, JSON.stringify(b.sources), b.play_order, b.active !== false]);
      else await d.query('INSERT INTO radio_schedule (station_id, title_ar, days, start_min, end_min, sources, play_order) VALUES ($1,$2,$3,$4,$5,$6,$7)', [Number(b.station_id), str(b.title_ar, 80), days, s, e, JSON.stringify(b.sources), b.play_order]);
      break;
    }
    case 'block-delete': await d.query('DELETE FROM radio_schedule WHERE id=$1', [Number(b.id)]); break;
    case 'rights': {
      if (!RIGHTS.includes(String(b.status))) return bad();
      const f = ['embed', 'live', 'continuous', 'rehost', 'download', 'modify', 'apps', 'ads'].map((k) => !!b[k]);
      await d.query('UPDATE radio_rights SET status=$2, license=$3, license_url=$4, attribution=$5, restrictions=$6, verified_on=current_date, embed=$7, live=$8, continuous=$9, rehost=$10, download=$11, modify=$12, apps=$13, ads=$14 WHERE key=$1',
        [str(b.key, 40), b.status, str(b.license, 300), str(b.license_url, 300), str(b.attribution, 300), str(b.restrictions, 1000), ...f]);
      break;
    }
    case 'check': { const r = await checkSome(40); resetRadioCache(); return NextResponse.json({ done: true, ...r }); }
    default: return bad();
  }
  resetRadioCache(); return NextResponse.json({ ok: true });
}
