import type { Metadata } from 'next';
import { XPrayer, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.id.prayerEyebrow };
export default function Page() { return <XPrayer lang="id" />; }
