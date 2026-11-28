import type { Metadata } from 'next';
import { XBookSection } from '@/components/XPages';
import { book, books } from '@/lib/intl-books';
export const dynamicParams = false;
export function generateStaticParams() { return books('id').flatMap((b) => b.sections.map((_, i) => ({ slug: b.slug, n: String(i + 1) }))); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string; n: string }> }): Promise<Metadata> { const p = await params; const b = book('id', p.slug); return { title: b ? `${b.sections[Number(p.n) - 1]?.h ?? ''} — ${b.title}` : undefined }; }
export default async function Page({ params }: { params: Promise<{ slug: string; n: string }> }) { const p = await params; return <XBookSection lang="id" slug={p.slug} n={Number(p.n)} />; }
