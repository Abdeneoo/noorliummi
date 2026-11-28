import type { Metadata } from 'next';
import { XAdhkar, XP } from '@/components/XPages';
export const metadata: Metadata = { title: XP.id.adhkarTitle };
export default function Page() { return <XAdhkar lang="id" />; }
