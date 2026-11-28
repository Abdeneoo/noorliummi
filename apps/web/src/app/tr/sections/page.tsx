import type { Metadata } from 'next';
import { XSections, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.tr.allTools };
export default function Page() { return <XSections lang="tr" />; }
