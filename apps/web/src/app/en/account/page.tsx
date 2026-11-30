import type { Metadata } from 'next';
import Account from '@/components/Account';
export const metadata: Metadata = { title: 'My account', robots: { index: false, follow: false } };
/** The account screen in English. Interface wording translated by the site (not religious text); creating an athar page is in Arabic. */
export default function Page() {
  return (<article style={{ maxWidth: 760, margin: '0 auto' }}><header className="page-head"><p className="eyebrow">Sadaqah Jariyah</p><h1>My account</h1><p>An optional account with email and password: to edit your athar pages and keep your progress from any device. Creating an athar page and study circles are in Arabic for now.</p></header><Account lang="en" /></article>);
}
