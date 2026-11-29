import { NextResponse } from 'next/server';
import { countListen, nowPlaying, stationSchedule } from '@/lib/radio';
import { rateLimited } from '@/lib/db';
export const dynamic = 'force-dynamic';
/** Now playing on a station: the recording, how far into it every listener is, what comes next, and the schedule.
 *  ?after=<url> returns the following recording (a listener whose file ended); ?listen=1 adds one to the day's anonymous count. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug; const q = new URL(req.url).searchParams;
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const n = await nowPlaying(slug, Date.now(), q.get('after') ?? undefined).catch(() => null);
  if (!n) return NextResponse.json({ error: 'not found' }, { status: 404 });
  if (q.get('listen') === '1' && !rateLimited(req, `radio-listen-${slug}`, 6, 3600_000)) await countListen(slug);
  return NextResponse.json({ ...n, schedule: await stationSchedule(slug) }, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
}
