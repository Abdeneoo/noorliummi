import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { db } from './db';

/** Admin access: ADMIN_TOKEN lives only in the server's secrets file. Without it, the admin area is disabled.
 *  The browser never keeps that token: signing in opens a random 8-hour session whose SHA-256 hash is stored in admin_sessions,
 *  so a stolen cookie expires, can be ended from the server, and reveals nothing about the token. */
export const COOKIE = 'noor_admin';
const HOURS = 8;
const h = (t: string) => createHash('sha256').update(t).digest('hex');
export const adminEnabled = () => (process.env.ADMIN_TOKEN ?? '').trim().length >= 32;
export function tokenOk(t: string | undefined | null): boolean {
  const want = (process.env.ADMIN_TOKEN ?? '').trim(); if (want.length < 32 || !t) return false;
  const a = Buffer.from(t); const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}
const cookieOf = (req: Request) => { const c = req.headers.get('cookie') ?? ''; const v = c.split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1); return v && /^[a-f0-9]{64}$/.test(v) ? v : null; };
export async function isAdmin(req: Request): Promise<boolean> {
  if (!adminEnabled()) return false;
  const v = cookieOf(req); if (!v) return false;
  try { const r = await db().query('SELECT 1 FROM admin_sessions WHERE token_hash = $1 AND expires_at > now()', [h(v)]); return !!r.rowCount; } catch { return false; }
}
/** Opens an admin session and returns the cookie value (shown to the browser once, never stored in clear). */
export async function openAdminSession(): Promise<string> {
  const s = randomBytes(32).toString('hex');
  await db().query(`INSERT INTO admin_sessions (token_hash, expires_at) VALUES ($1, now() + interval '${HOURS} hours')`, [h(s)]);
  await db().query('DELETE FROM admin_sessions WHERE expires_at < now()');
  return s;
}
export async function endAdminSession(req: Request, all = false) {
  if (all) { await db().query('DELETE FROM admin_sessions'); return; }
  const v = cookieOf(req); if (v) await db().query('DELETE FROM admin_sessions WHERE token_hash = $1', [h(v)]);
}
export const adminCookie = (s: string) => ({ name: COOKIE, value: s, httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' as const, path: '/', maxAge: HOURS * 3600 });
/** State-changing admin requests must come from our own page (cookie is SameSite=Strict as well). */
export const sameOrigin = (req: Request) => req.headers.get('x-noor-admin') === '1';
