import type { Metadata } from 'next';
import { XUmrah, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.ur.umrahTitle };
export default function Page() { return <XUmrah lang="ur" />; }
