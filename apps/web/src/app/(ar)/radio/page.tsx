import type { Metadata } from 'next';
import { og } from '@/lib/og-page';
import RadioHub, { type RStation } from '@/components/RadioHub';
import { stations } from '@/lib/radio';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'إذاعة نور لأمي — محطات القرآن والأذكار والسيرة', description: 'إذاعة نور لأمي: محطات بث مستمر للقرآن الكريم بأصوات كبار القرّاء، والأذكار، والسيرة والدروس، بجدول برامج يومي — بلا إعلانات. ومعها روابط الإذاعات الرسمية من القاهرة والسعودية.', alternates: { canonical: '/radio' }, openGraph: og('/radio', 'ar', 'إذاعة نور لأمي') };
export default async function Radio() {
  const list = (await stations().catch(() => [])) as RStation[];
  return (
    <article style={{ maxWidth: 960, margin: '0 auto' }}>
      <header className="page-head"><p className="eyebrow">استمع</p><h1>إذاعة نور لأمي</h1>
        <p>محطات تبث على مدار الساعة بجدول برامج يومي: كل المستمعين يسمعون اللحظة نفسها، كأنها إذاعة. اضغط ▶ واستمر في تصفح الموقع.</p></header>
      <RadioHub initial={list} />
      <section className="note">
        <p><strong>من أين التسجيلات؟</strong> كل محطة تُبنى من تسجيلات منشورة بإذن أو برخصة مفتوحة: مصاحف ودروس IslamHouse (بإذن مكتوب)، وحصن المسلم المسموع من OpenDua (CC BY 4.0). يُشغَّل الملف من مصدره كما هو، دون قصّ لآية ولا دمج ولا صوت مولّد ولا إعلانات.</p>
        <p>إذاعتا القرآن الكريم من القاهرة والسعودية تُفتحان من منصاتهما الرسمية، ولا نعيد بثهما ولا نسجّلهما. قد تعرض المنصة الرسمية إعلاناتها. <a href="/sources">المصادر والتراخيص</a></p>
      </section>
    </article>
  );
}
