import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { db } from './db';
import { hashPassword, passwordProblem, verifyPassword } from './password';

/** Email + password accounts. A session cookie lasts 60 days. Passwords are kept only as scrypt hashes; session and reset tokens only as SHA-256 hashes. */
export const SESSION = 'noor_s';
const h = (t: string) => createHash('sha256').update(t).digest('hex');
const EMAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9.-]{1,180}\.[a-z]{2,24}$/;
export function normEmail(e: unknown): string | null {
  const s = typeof e === 'string' ? e.trim().toLowerCase() : '';
  return s.length <= 254 && EMAIL.test(s) ? s : null;
}
type Result = { session: string } | { error: string; status: number };
async function openSession(userId: string | number): Promise<string> {
  const s = randomBytes(32).toString('hex');
  await db().query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '60 days')", [h(s), userId]);
  await db().query('UPDATE users SET last_login = now() WHERE id = $1', [userId]);
  return s;
}
/** New account when email is not configured on this server: opens straight away (an address that already has one is refused). */
export async function register(email: string, pw: string): Promise<Result> {
  const bad = passwordProblem(pw, email); if (bad) return { error: bad, status: 400 };
  const hash = await hashPassword(pw);
  const r = await db().query<{ id: string }>('INSERT INTO users (email, password_hash, password_set_at, last_login) VALUES ($1, $2, now(), now()) ON CONFLICT (email) DO NOTHING RETURNING id', [email, hash]);
  if (!r.rowCount) return { error: 'هذا البريد له حساب بالفعل. سجّل الدخول، أو استخدم «نسيت كلمة المرور».', status: 409 };
  return { session: await openSession(r.rows[0].id) };
}
/** New account with email confirmation. The answer to the browser is the same whether the address is new, waiting, or already
 *  registered, so the form never tells anyone which addresses have accounts; the difference goes only to that mailbox.
 *  Returns what to send: a confirmation link, a "you already have an account" note, or nothing (too many requests). */
export async function registerPending(email: string, pw: string): Promise<{ error: string; status: number } | { mail: 'verify'; token: string } | { mail: 'exists' } | { mail: 'none' }> {
  const bad = passwordProblem(pw, email); if (bad) return { error: bad, status: 400 };
  const recent = await db().query("SELECT count(*)::int AS n FROM login_links WHERE email = $1 AND created_at > now() - interval '15 minutes'", [email]);
  const cur = await db().query<{ id: string; status: string }>('SELECT id, status FROM users WHERE email = $1', [email]);
  if (cur.rows[0] && cur.rows[0].status !== 'pending') return recent.rows[0].n >= 3 ? { mail: 'none' } : (await db().query("INSERT INTO login_links (token_hash, email, expires_at, purpose, used_at) VALUES ($1, $2, now(), 'verify', now())", [h(randomBytes(32).toString('hex')), email]), { mail: 'exists' });
  if (recent.rows[0].n >= 3) return { mail: 'none' };
  const hash = await hashPassword(pw);
  // A waiting sign-up belongs to nobody yet: the newest password replaces the old one, and only the mailbox owner can activate it.
  await db().query("INSERT INTO users (email, password_hash, password_set_at, status) VALUES ($1, $2, now(), 'pending') ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, password_set_at = now() WHERE users.status = 'pending'", [email, hash]);
  const t = randomBytes(32).toString('hex');
  await db().query("INSERT INTO login_links (token_hash, email, expires_at, purpose) VALUES ($1, $2, now() + interval '24 hours', 'verify')", [h(t), email]);
  await db().query("DELETE FROM users WHERE status = 'pending' AND created_at < now() - interval '7 days'").catch(() => {});
  return { mail: 'verify', token: t };
}
/** Uses a confirmation link: the account becomes active and a session opens on this device. */
export async function useVerifyToken(t: string): Promise<Result> {
  if (!/^[a-f0-9]{64}$/.test(t)) return { error: 'الرابط غير صالح.', status: 400 };
  const used = await db().query<{ email: string }>("UPDATE login_links SET used_at = now() WHERE token_hash = $1 AND purpose = 'verify' AND used_at IS NULL AND expires_at > now() RETURNING email", [h(t)]);
  if (!used.rowCount) return { error: 'الرابط غير صالح أو انتهت مدته أو استُخدم من قبل. سجّل من جديد ليصلك رابط آخر.', status: 400 };
  const u = await db().query<{ id: string }>("UPDATE users SET status = 'active', email_verified_at = now() WHERE email = $1 AND status = 'pending' RETURNING id", [used.rows[0].email]);
  if (!u.rowCount) return { error: 'هذا الحساب مفعّل بالفعل. سجّل الدخول.', status: 400 };
  return { session: await openSession(u.rows[0].id) };
}
const WRONG = 'البريد أو كلمة المرور غير صحيحة.';
/** Sign in. After 8 wrong passwords for one address from one network address in 15 minutes, that pair waits 15 minutes — so a
 *  stranger cannot lock someone else out. A much higher count for the address alone (40) still stops a spread-out guessing run. */
export async function signIn(email: string, pw: string, ip = ''): Promise<Result> {
  const f = await db().query<{ mine: number; total: number }>("SELECT count(*) FILTER (WHERE ip = $2)::int AS mine, count(*)::int AS total FROM login_failures WHERE email = $1 AND at > now() - interval '15 minutes'", [email, ip]);
  if (f.rows[0].mine >= 8 || f.rows[0].total >= 40) return { error: 'محاولات خاطئة كثيرة لهذا البريد. انتظر 15 دقيقة أو استخدم «نسيت كلمة المرور».', status: 429 };
  const u = await db().query<{ id: string; password_hash: string | null; status: string }>('SELECT id, password_hash, status FROM users WHERE email = $1', [email]);
  const row = u.rows[0];
  const ok = await verifyPassword(typeof pw === 'string' ? pw : '', row?.password_hash);
  if (!ok || !row) {
    await db().query('INSERT INTO login_failures (email, ip) VALUES ($1, $2)', [email, ip]);
    await db().query("DELETE FROM login_failures WHERE at < now() - interval '1 day'");
    return { error: row && !row.password_hash ? `${WRONG} إن كان حسابك قديمًا (قبل كلمات المرور) فاستخدم «نسيت كلمة المرور» لتعيين واحدة.` : WRONG, status: 401 };
  }
  if (row.status === 'blocked') return { error: 'هذا الحساب موقوف.', status: 403 };
  if (row.status === 'pending') return { error: 'الحساب لم يُفعَّل بعد. افتح رابط التفعيل الذي وصل بريدك، أو سجّل من جديد ليصلك رابط آخر.', status: 403 };
  await db().query('DELETE FROM login_failures WHERE email = $1 AND ip = $2', [email, ip]);
  return { session: await openSession(row.id) };
}
/** Signs this account out of every other device; this one stays signed in. Returns how many sessions ended. */
export async function endOtherSessions(req: Request, user: User): Promise<number> {
  const c = req.headers.get('cookie') ?? ''; const v = c.split(/;\s*/).find((x) => x.startsWith(`${SESSION}=`))?.slice(SESSION.length + 1) ?? '';
  const r = await db().query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [user.id, h(v)]); return r.rowCount ?? 0;
}
/** "Forgot password": a one-time link valid 30 minutes, only for an existing account; at most 3 per 15 minutes. */
export async function newResetToken(email: string): Promise<string | null> {
  const u = await db().query('SELECT 1 FROM users WHERE email = $1 AND status = \'active\'', [email]);
  if (!u.rowCount) return null;
  const r = await db().query("SELECT count(*)::int AS n FROM login_links WHERE email = $1 AND created_at > now() - interval '15 minutes'", [email]);
  if (r.rows[0].n >= 3) return null;
  const t = randomBytes(32).toString('hex');
  await db().query("INSERT INTO login_links (token_hash, email, expires_at, purpose) VALUES ($1, $2, now() + interval '30 minutes', 'reset')", [h(t), email]);
  await db().query("DELETE FROM login_links WHERE expires_at < now() - interval '1 day'");
  return t;
}
/** Uses a reset link: sets the new password, signs out every other device, and opens a session here. */
export async function useResetToken(t: string, pw: string): Promise<Result> {
  if (!/^[a-f0-9]{64}$/.test(t)) return { error: 'الرابط غير صالح.', status: 400 };
  const peek = await db().query<{ email: string }>("SELECT email FROM login_links WHERE token_hash = $1 AND purpose = 'reset' AND used_at IS NULL AND expires_at > now()", [h(t)]);
  if (!peek.rowCount) return { error: 'الرابط غير صالح أو انتهت مدته أو استُخدم من قبل. اطلب رابطًا جديدًا.', status: 400 };
  const bad = passwordProblem(pw, peek.rows[0].email); if (bad) return { error: bad, status: 400 };
  const used = await db().query<{ email: string }>("UPDATE login_links SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL RETURNING email", [h(t)]);
  if (!used.rowCount) return { error: 'استُخدم هذا الرابط من قبل.', status: 400 };
  const u = await db().query<{ id: string }>("UPDATE users SET password_hash = $2, password_set_at = now() WHERE email = $1 AND status = 'active' RETURNING id", [used.rows[0].email, await hashPassword(pw)]);
  if (!u.rowCount) return { error: 'الحساب غير متاح.', status: 400 };
  await db().query('DELETE FROM sessions WHERE user_id = $1', [u.rows[0].id]);
  await db().query('DELETE FROM login_failures WHERE email = $1', [used.rows[0].email]);
  return { session: await openSession(u.rows[0].id) };
}
/** Change password while signed in (the current one is required if the account has one). Other devices are signed out. */
export async function changePassword(req: Request, user: User, current: unknown, next: unknown): Promise<{ ok: true } | { error: string; status: number }> {
  const r = await db().query<{ password_hash: string | null }>('SELECT password_hash FROM users WHERE id = $1', [user.id]);
  const had = r.rows[0]?.password_hash;
  if (had && !(await verifyPassword(typeof current === 'string' ? current : '', had))) return { error: 'كلمة المرور الحالية غير صحيحة.', status: 400 };
  const bad = passwordProblem(next, user.email); if (bad) return { error: bad, status: 400 };
  await db().query('UPDATE users SET password_hash = $2, password_set_at = now() WHERE id = $1', [user.id, await hashPassword(next as string)]);
  const c = req.headers.get('cookie') ?? ''; const v = c.split(/;\s*/).find((x) => x.startsWith(`${SESSION}=`))?.slice(SESSION.length + 1) ?? '';
  await db().query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [user.id, h(v)]);
  return { ok: true };
}
export async function hasPassword(id: number) { const r = await db().query('SELECT password_hash IS NOT NULL AS p FROM users WHERE id = $1', [id]); return !!r.rows[0]?.p; }
export interface User { id: number; email: string }
export async function currentUser(req: Request): Promise<User | null> {
  const c = req.headers.get('cookie') ?? '';
  const v = c.split(/;\s*/).find((x) => x.startsWith(`${SESSION}=`))?.slice(SESSION.length + 1);
  if (!v || !/^[a-f0-9]{64}$/.test(v)) return null;
  try {
    const r = await db().query<{ id: string; email: string }>('SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now() AND u.status = \'active\'', [h(v)]);
    return r.rowCount ? { id: Number(r.rows[0].id), email: r.rows[0].email } : null;
  } catch { return null; }
}
export async function endSession(req: Request) {
  const c = req.headers.get('cookie') ?? ''; const v = c.split(/;\s*/).find((x) => x.startsWith(`${SESSION}=`))?.slice(SESSION.length + 1);
  if (v) await db().query('DELETE FROM sessions WHERE token_hash = $1', [h(v)]);
}
export const sessionCookie = (s: string) => `${SESSION}=${s}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 86400}`;
export const clearCookie = `${SESSION}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
/** State-changing account requests must come from our own pages. */
export const sameSite = (req: Request) => req.headers.get('x-noor') === '1';
