import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { og } from '@/lib/og-page';
import { STATIONS } from '@/lib/radio-catalog';
import { nowPlaying, stationSchedule } from '@/lib/radio';
import RadioStation from '@/components/RadioStation';
export const dynamic = 'force-dynamic';
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = (await params).slug; const s = STATIONS.find((x) => x.slug === slug);
  return s ? { title: `${s.title_ar} — إذاعة نور لأمي`, description: s.about_ar, alternates: { canonical: `/radio/${s.slug}` }, openGraph: og(`/radio/${s.slug}`, 'ar', s.title_ar) } : {};
}
export default async function Station({ params }: P) {
  const slug = (await params).slug; if (!/^[a-z0-9-]{2,40}$/.test(slug)) notFound();
  const n = await nowPlaying(slug).catch(() => null); if (!n || n.status === 'paused' || n.status === 'rejected') notFound();
  const schedule = await stationSchedule(slug).catch(() => []);
  return (
    <article style={{ maxWidth: 820, margin: '0 auto' }}>
      <p className="crumbs"><Link href="/radio">إذاعة نور لأمي</Link></p>
      <RadioStation initial={{ ...n, schedule }} />
    </article>
  );
}
