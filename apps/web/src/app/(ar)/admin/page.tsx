import type { Metadata } from 'next';
import AdminPanel from '@/components/AdminPanel';
export const metadata: Metadata = { title: 'المراجعة', robots: { index: false, follow: false, nocache: true } };
export default function Admin() {
  return (
    <article className="adm-page"><AdminPanel /></article>
  );
}
