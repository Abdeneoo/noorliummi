import type { Metadata } from 'next';
import { XFiqh, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.id.fiqhTitle };
export default function Page() { return <XFiqh lang="id" />; }
