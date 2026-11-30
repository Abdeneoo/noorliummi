import type { Metadata } from 'next';
import { og } from '@/lib/og-page';
import PrivacyPage from '@/content/privacy';
export const metadata: Metadata = { title: 'Privacy and terms', openGraph: og('/en/privacy', 'en', 'Privacy and terms') };
export default function Privacy() { return <PrivacyPage lang="en" />; }
