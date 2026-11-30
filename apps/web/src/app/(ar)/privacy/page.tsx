import type { Metadata } from 'next';
import { og } from '@/lib/og-page';
import PrivacyPage from '@/content/privacy';
export const metadata: Metadata = { title: 'الخصوصية والشروط', openGraph: og('/privacy', 'ar', 'الخصوصية والشروط') };
export default function Privacy() { return <PrivacyPage lang="ar" />; }
