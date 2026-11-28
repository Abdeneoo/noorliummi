import type { Metadata } from 'next';
import { XPrayer, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.ur.prayerEyebrow };
export default function Page() { return <XPrayer lang="ur" />; }
