import { NextResponse } from 'next/server';
import { maybeCheck, stations } from '@/lib/radio';
export const dynamic = 'force-dynamic';
/** Every station with what it is playing now. Public, cached briefly; no listener data. */
export async function GET() {
  maybeCheck();
  try { return NextResponse.json({ stations: await stations() }, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=15' } }); }
  catch { return NextResponse.json({ stations: [] }, { status: 503 }); }
}
