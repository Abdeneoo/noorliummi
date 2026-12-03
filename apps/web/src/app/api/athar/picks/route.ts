import { NextResponse } from 'next/server';
import { pickList } from '@/lib/athar-picks';
/** The duas and hadiths a page owner can choose from (short labels only; the page shows the full text). */
export async function GET() {
  return NextResponse.json({ picks: await pickList() }, { headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400' } });
}
