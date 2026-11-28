import type { Metadata } from 'next';
import { XTimes, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.id.timesTitle };
export default function Page() { return <XTimes lang="id" />; }
