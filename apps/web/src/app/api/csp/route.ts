import { appendFile, mkdir, stat, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/db';
/** Content-policy reports from browsers (what was blocked, on which page). Kept in the same self-hosted error log as script
 *  errors; no IP address or user agent is stored. Browser extensions cause many false reports, so those sources are dropped. */
export const dynamic = 'force-dynamic';
const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').slice(0, n) : '');
export async function POST(req: Request) {
  if (rateLimited(req, 'csp', 20, 3600_000)) return new NextResponse(null, { status: 204 });
  let b: Record<string, unknown> = {}; try { const j = JSON.parse((await req.text()).slice(0, 8000)); b = (j['csp-report'] ?? (Array.isArray(j) ? j[0]?.body : j) ?? {}) as Record<string, unknown>; } catch { return new NextResponse(null, { status: 204 }); }
  const blocked = clip(b['blocked-uri'] ?? b.blockedURL, 200); const dirv = clip(b['violated-directive'] ?? b.effectiveDirective, 60);
  if (!dirv || /^(chrome|moz|safari|webkit)-extension|^about|^data$/.test(blocked)) return new NextResponse(null, { status: 204 });
  let page = clip(b['document-uri'] ?? b.documentURL, 300); try { page = new URL(page).pathname; } catch { /* keep */ }
  const line = JSON.stringify({ t: new Date().toISOString(), p: page.slice(0, 200), m: `CSP ${dirv}: ${blocked.replace(/[?#].*$/, '')}`, s: '', k: 'csp' }) + '\n';
  const dir = join(process.env.NOOR_HOME || '/tmp/noor', 'reports'); const f = join(dir, 'client-errors.log');
  try { await mkdir(dir, { recursive: true }); try { if ((await stat(f)).size > 1_000_000) await rename(f, `${f}.1`); } catch { /* none yet */ } await appendFile(f, line); } catch { /* never fail the visitor */ }
  return new NextResponse(null, { status: 204 });
}
