import type { Metadata } from 'next';
import { XBook } from '@/components/XPages';
import { book, books } from '@/lib/intl-books';
export const dynamicParams = false;
export function generateStaticParams() { return books('tr').map((b) => ({ slug: b.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { return { title: book('tr', (await params).slug)?.title }; }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) { return <XBook lang="tr" slug={(await params).slug} />; }
