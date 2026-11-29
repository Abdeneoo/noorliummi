import type { Metadata } from 'next';
import { og } from '@/lib/og-page';
import RadioCards from '@/components/RadioCards';
export const metadata: Metadata = { title: 'إذاعات القرآن الكريم — بث مباشر', description: 'إذاعة القرآن الكريم من القاهرة وإذاعة القرآن الكريم السعودية، من مشغّليهما الرسميين.', openGraph: og('/radio', 'ar', 'إذاعات القرآن الكريم — بث مباشر') };
export default function Radio() {
  return (
    <article style={{ maxWidth: 860, margin: '0 auto' }}>
      <header className="page-head"><p className="eyebrow">استمع</p><h1>إذاعات القرآن الكريم — بث مباشر</h1>
        <p>اضغط «استمع الآن» فيُفتح المشغّل الرسمي للإذاعة في نافذة صغيرة، ويستمر البث وأنت تتصفح الموقع.</p></header>
      <RadioCards />
      <p className="note">البث من المنصات الرسمية للإذاعتين ولا يمر بخوادمنا ولا يُسجَّل. قد تعرض المنصة الرسمية إعلاناتها.</p>
    </article>
  );
}
