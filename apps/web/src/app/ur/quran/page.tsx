import type { Metadata } from 'next';
import { IntlHome } from '@/components/IntlPages';
import { INTL } from '@/lib/intl';
export const metadata: Metadata = { title: INTL.ur.quran };
export default function Quran() { return <IntlHome lang="ur" />; }
