import type { Metadata } from 'next';
import { XFiqh, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.tr.fiqhTitle };
export default function Page() { return <XFiqh lang="tr" />; }
