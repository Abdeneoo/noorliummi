import type { Metadata } from 'next';
import Link from 'next/link';
import { og } from '@/lib/og-page';
import VolunteerForm from '@/components/VolunteerForm';
export const metadata: Metadata = { title: 'ساهم معنا في الترجمة', description: 'تطوّع لترجمة واجهة «نور لأمي» أو مراجعتها إلى لغتك، صدقةً جارية.', openGraph: og('/contribute/translate', 'ar', 'ساهم معنا في الترجمة') };
export default function Translate() {
  return (
    <article style={{ maxWidth: 760, margin: '0 auto' }}>
      <header className="page-head"><p className="eyebrow"><Link href="/contribute">ساهم</Link></p><h1>ساهم معنا في الترجمة</h1>
        <p>«نور لأمي» منصة إسلامية مجانية بلا إعلانات، صدقة جارية. نبحث عن متطوعين يترجمون واجهة الموقع (القوائم والأزرار والرسائل) أو يراجعونها: الفرنسية، والأردية، والتركية، والإندونيسية، والإسبانية، والألمانية، والروسية، والبنغالية، والماليزية.</p></header>
      <section className="card" style={{ marginBottom: 16 }}><h2 style={{ marginTop: 0 }}>ماذا نترجم؟</h2>
        <p>واجهة الموقع فقط. أما النصوص الشرعية (الآيات والأحاديث والأذكار) فلا نترجمها نحن؛ نعرض ترجماتها المعتمدة من مصادرها. كل ترجمة للواجهة يراجعها شخص ثانٍ قبل نشرها.</p></section>
      <VolunteerForm />
    </article>
  );
}
