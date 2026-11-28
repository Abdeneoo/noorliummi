import type { Metadata } from 'next';
import IntlSearch, { SEARCH_UI } from '@/components/IntlSearch';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: SEARCH_UI.tr.h, robots: { index: false } };
export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return <IntlSearch lang="tr" q={((await searchParams).q ?? '').slice(0, 100)} />;
}
