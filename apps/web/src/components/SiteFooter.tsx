import Link from 'next/link';
import ReportLink from './ReportLink';
type Lang = 'ar' | 'en';
const C = {
  ar: { tag: 'نورٌ لا ينطفئ، وأثرٌ لا ينقطع', dua: 'صدقة جارية عن روح والدة صاحب المشروع، أمل مجدي منير — نسألكم لها الدعاء بالرحمة والمغفرة.', help: 'تريد مساعدة في إنشاء مشروع مماثل أو في الكود؟ تواصل مع صاحب المشروع', home: '/',
    cols: [['تصفّح', [['القرآن', '/quran'], ['الصلاة والأذان', '/prayer'], ['الأذكار', '/adhkar'], ['المعرفة', '/knowledge']]], ['المزيد', [['الأدوات', '/tools'], ['إضافة كروم', '/extension'], ['الصدقة الجارية', '/sadaqah'], ['الإهداء', '/dedication'], ['English', '/en'], ['اردو', '/ur'], ['Türkçe', '/tr'], ['Indonesia', '/id']]], ['عن الموقع', [['حسابي', '/account'], ['الأسرة والأطفال', '/family'], ['المصادر والتراخيص', '/sources'], ['كيف نتحقق', '/verify'], ['تقرير الشفافية', '/transparency'], ['للمطوّرين', '/developers'], ['الخصوصية والشروط', '/privacy'], ['الكود المفتوح', 'https://github.com/Abdeneoo/noorliummi']]]] as [string, [string, string][]][],
    bottom: 'مجاني بلا إعلانات · الحساب اختياري · مفتوح المصدر' },
  en: { tag: 'A light that never fades, a legacy that never ends', dua: 'Sadaqah jariyah for the founder’s mother, Amal Magdy Mounir — please remember her in your prayers.', help: 'Want help building a similar project or with the code? Contact the founder', home: '/en',
    cols: [['Browse', [['Quran', '/en/quran'], ['Prayer & Adhan', '/en/prayer'], ['Adhkar', '/en/adhkar'], ['Knowledge', '/en/knowledge']]], ['More', [['Tools', '/en/tools'], ['Sadaqah Jariyah', '/en/sadaqah'], ['Athar pages', '/en/athar'], ['Dedication', '/en/dedication'], ['العربية', '/'], ['اردو', '/ur'], ['Türkçe', '/tr'], ['Bahasa Indonesia', '/id']]], ['About', [['My account', '/account'], ['Sources & licences', '/en/sources'], ['Privacy & terms', '/en/privacy'], ['Open source code', 'https://github.com/Abdeneoo/noorliummi']]]] as [string, [string, string][]][],
    bottom: 'Free, no ads · accounts optional · Open source' },
};
export default function SiteFooter({ lang = 'ar' }: { lang?: Lang }) {
  const c = C[lang];
  return (
    <footer className="site">
      <div className="wrap foot">
        <div className="foot-brand">
          <Link href={c.home} className="brand">
            <svg className="mark" viewBox="0 0 28 34" aria-hidden="true"><path className="mark-arch" d="M3 33V15.5C3 8.8 7.8 4 14 1.5 20.2 4 25 8.8 25 15.5V33" /><path d="M14 11.5c2.6 3.2 3.9 5.6 3.9 7.7a3.9 3.9 0 0 1-7.8 0c0-2.1 1.3-4.5 3.9-7.7Z" fill="#C6A66B" /></svg>
            <span className="wordmark">{lang === 'ar' ? 'نور لأمي' : 'Noor Li Ummi'}</span>
          </Link>
          <p className="foot-tag">{c.tag}</p>
          <p className="foot-dua">{c.dua}</p>
          <p className="foot-help"><a href="https://www.facebook.com/3abdeneo" target="_blank" rel="noopener">{c.help} ↗</a></p>
        </div>
        <nav className="foot-cols" aria-label={lang === 'ar' ? 'روابط الموقع' : 'Site links'}>
          {c.cols.map(([h, links]) => (
            <div key={h}><p className="foot-h">{h}</p><ul>{links.map(([l, href]) => <li key={href}>{href.startsWith('http') ? <a href={href} rel="noopener">{l}</a> : <Link href={href} lang={l === 'English' ? 'en' : l === 'العربية' ? 'ar' : undefined}>{l}</Link>}</li>)}</ul></div>
          ))}
        </nav>
      </div>
      <div className="wrap foot-bottom"><span>{c.bottom}</span><span><ReportLink label={lang === 'ar' ? 'بلّغ عن خطأ في هذه الصفحة' : 'Report a mistake on this page'} /></span><span className="foot-credit">{lang === 'ar' ? 'تم إنشاؤه بواسطة' : 'Built by'} <a href="https://adpilots.agency/" target="_blank" rel="noopener">AdPilots</a></span><span>{`© ${new Date().getFullYear()} ${lang === 'ar' ? 'نور لأمي' : 'Noor Li Ummi'}`}</span></div>
    </footer>
  );
}
