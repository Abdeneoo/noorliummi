import type { Metadata } from 'next';
import { XHome } from '@/components/XPages';
import { INTL } from '@/lib/intl';
export const metadata: Metadata = { title: { absolute: `${INTL.ur.site} — ${INTL.ur.tagline}` }, alternates: { languages: { ar: '/', en: '/en', tr: '/tr', id: '/id', ur: '/ur' } } };
export default function Home() { return <XHome lang="ur" />; }
