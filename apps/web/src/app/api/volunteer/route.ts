import { NextResponse } from 'next/server';
import { db, rateLimitedDb } from '@/lib/db';
import { sameSite } from '@/lib/auth';
export const dynamic = 'force-dynamic';
const LANGS = new Set(['fr', 'ur', 'tr', 'id', 'es', 'de', 'ru', 'bn', 'ms', 'en', 'other']);
/** A translation volunteer applies. Stored for the owner only; nothing is published from here. */
export async function POST(req: Request) {
  if (!sameSite(req)) return NextResponse.json({ error: 'طلب غير صالح.' }, { status: 400 });
  if ((await rateLimitedDb(req, 'volunteer', 5, 3600_000))) return NextResponse.json({ error: 'محاولات كثيرة. حاول بعد ساعة.' }, { status: 429 });
  const b = await req.json().catch(() => ({})) as Record<string, unknown>; const s = (k: string, n: number) => String(b[k] ?? '').trim().slice(0, n);
  const contact = s('contact', 160), native = s('native', 40), role = s('role', 10);
  const langs = (Array.isArray(b.langs) ? b.langs : []).map(String).filter((l) => LANGS.has(l)).slice(0, 10);
  if (contact.length < 3) return NextResponse.json({ error: 'اكتب وسيلة تواصل (بريد أو رقم).' }, { status: 400 });
  if (native.length < 2 || !langs.length || !['translate', 'review', 'both'].includes(role)) return NextResponse.json({ error: 'أكمل اللغة والدور.' }, { status: 400 });
  if (b.consent !== true) return NextResponse.json({ error: 'نحتاج موافقتك على استخدام الترجمة في المشروع.' }, { status: 400 });
  await db().query('INSERT INTO translation_volunteers (name, show_name, contact, native, langs, role, note, consent) VALUES ($1,$2,$3,$4,$5,$6,$7,true)', [s('name', 80), b.show_name === true, contact, native, langs, role, s('note', 2000)]);
  return NextResponse.json({ ok: true });
}
