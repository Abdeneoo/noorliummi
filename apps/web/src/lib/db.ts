import 'server-only';
import { createHmac } from 'node:crypto';
import { Pool } from 'pg';

let pool: Pool | null = null;
/** Connection pool for the noorliummi database only. DATABASE_URL comes from the server's secrets file. */
export function db(): Pool {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  return (pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 30000 }));
}

/** The visitor's address as our own proxy saw it. Caddy appends the real client address last; anything before it in
 *  X-Forwarded-For was typed by the client and is not trusted. */
export function clientIp(req: Request): string { const xs = (req.headers.get('x-forwarded-for') ?? '').split(',').map((x) => x.trim()).filter(Boolean); return xs[xs.length - 1] || 'local'; }
// Light per-address limit in memory (single process) for ordinary routes.
const hits = new Map<string, number[]>();
export function rateLimited(req: Request, bucket: string, max: number, windowMs: number): boolean {
  const key = `${bucket}:${clientIp(req)}`; const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) { hits.set(key, list); return true; }
  list.push(now); hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return false;
}
/** Limit kept in the database for sensitive routes (sign-in, sign-up, password reset, admin, creating pages): it survives a
 *  restart and is shared by every process. Falls back to the in-memory limit if the database cannot be reached. */
/** What the database keeps instead of a network address: a keyed fingerprint that changes every day, so the stored rows cannot
 *  be turned back into addresses or followed from one day to the next. */
export function ipKey(req: Request): string {
  const day = new Date().toISOString().slice(0, 10);
  return createHmac('sha256', `${process.env.ADMIN_TOKEN ?? 'noor'}:${day}`).update(clientIp(req)).digest('hex').slice(0, 32);
}
export async function rateLimitedDb(req: Request, bucket: string, max: number, windowMs: number, who = ipKey(req)): Promise<boolean> {
  try {
    const secs = Math.ceil(windowMs / 1000);
    const r = await db().query<{ n: number }>("SELECT count(*)::int AS n FROM rate_hits WHERE bucket = $1 AND who = $2 AND at > now() - make_interval(secs => $3)", [bucket, who, secs]);
    if (r.rows[0].n >= max) return true;
    await db().query('INSERT INTO rate_hits (bucket, who) VALUES ($1, $2)', [bucket, who]);
    if (Math.random() < 0.02) await db().query("DELETE FROM rate_hits WHERE at < now() - interval '1 day'");
    return false;
  } catch { return rateLimited(req, bucket, max, windowMs); }
}
