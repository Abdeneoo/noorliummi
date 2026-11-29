import { NextResponse } from 'next/server';
import { quranReciters } from '@/lib/quran-reciters';
export const dynamic = 'force-dynamic';
/** Every reciter with continuous recitation (MP3Quran + IslamHouse), best known first. Audio is streamed from its source.
 *  A version plays surah n from `server` + nnn.mp3 (mq) or from /api/v1/album?id=<album> (ih); `list` = surahs present when not all 114. */
export async function GET() {
  const list = await quranReciters();
  return NextResponse.json({ count: list.length, sources: ['MP3Quran.net (stream)', 'IslamHouse (written approval 26-11-2026)'], reciters: list },
    { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=3600' } });
}
