import type { Metadata } from 'next';
import { XAdhkarCh, XP } from '@/components/XPages';
import { ADHKAR } from '@/lib/adhkar';
import { adhkarTranslations } from '@/lib/adhkar-tr';
export const dynamicParams = false;
export function generateStaticParams() { return ADHKAR.map((c) => ({ id: String(c.id) })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { const id = Number((await params).id); return { title: adhkarTranslations(id).id?.title ?? XP.id.adhkarTitle }; }
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <XAdhkarCh lang="id" id={Number((await params).id)} />; }
