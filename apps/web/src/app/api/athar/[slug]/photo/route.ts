import { NextResponse } from 'next/server';
import { isSlug } from '@/lib/athar';
import { editablePageId, photoInfo, setPhotoStatus } from '@/lib/athar-store';
import { cleanJpeg, dropPhoto, MAX_PHOTO, readPhoto, writePhoto } from '@/lib/athar-photo';
import { isAdmin } from '@/lib/admin';
import { currentUser } from '@/lib/auth';
import { rateLimitedDb } from '@/lib/db';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ slug: string }> };
const no = (status = 404) => new NextResponse(null, { status });

/** The photo is served to everyone once approved; before that only the site owner (admin) can see it. */
export async function GET(req: Request, { params }: Ctx) {
  const { slug } = await params; if (!isSlug(slug)) return no();
  const p = await photoInfo(slug); if (!p || p.status === 'removed' || p.photo_status === 'none') return no();
  const approved = p.photo_status === 'approved' && p.status === 'active';
  if (!approved && !(await isAdmin(req))) return no();
  const data = await readPhoto(p.id); if (!data) return no();
  return new NextResponse(new Uint8Array(data), { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': approved ? 'public, max-age=86400' : 'private, no-store' } });
}

/** The page owner uploads a small JPEG (the browser shrinks it first). It waits for approval before visitors see it. */
export async function POST(req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!isSlug(slug) || (await rateLimitedDb(req, 'photo', 10, 3600_000))) return NextResponse.json({ error: 'غير مسموح الآن. حاول لاحقًا.' }, { status: 429 });
  const u = await currentUser(req); const id = await editablePageId(slug, req.headers.get('x-edit-token') ?? '', u?.id ?? null);
  if (!id) return NextResponse.json({ error: 'غير مسموح.' }, { status: 403 });
  const len = Number(req.headers.get('content-length') ?? 0); if (len > MAX_PHOTO) return NextResponse.json({ error: 'الصورة كبيرة.' }, { status: 413 });
  const raw = Buffer.from(await req.arrayBuffer()); if (!raw.length || raw.length > MAX_PHOTO) return NextResponse.json({ error: 'الصورة كبيرة أو فارغة.' }, { status: 413 });
  const jpg = cleanJpeg(raw); if (!jpg) return NextResponse.json({ error: 'الملف ليس صورة صالحة.' }, { status: 400 });
  await writePhoto(id, jpg); await setPhotoStatus(id, 'pending');
  return NextResponse.json({ ok: true, status: 'pending' });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { slug } = await params; if (!isSlug(slug)) return no(403);
  const u = await currentUser(req); const id = await editablePageId(slug, req.headers.get('x-edit-token') ?? '', u?.id ?? null);
  if (!id) return NextResponse.json({ error: 'غير مسموح.' }, { status: 403 });
  await dropPhoto(id); await setPhotoStatus(id, 'none');
  return NextResponse.json({ ok: true });
}
