import type { Metadata } from 'next';
import { XAdhkar, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.tr.adhkarTitle };
export default function Page() { return <XAdhkar lang="tr" />; }
