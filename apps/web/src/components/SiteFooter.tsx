import Link from 'next/link';
import ReportLink from './ReportLink';
import { INTL } from '@/lib/intl';
import type { UiLang } from '@/lib/i18n';
type Lang = UiLang;
const C = {
  ar: { tag: 'نورٌ لا ينطفئ، وأثرٌ لا ينقطع', dua: 'صدقة جارية عن روح والدة صاحب المشروع، أمل مجدي منير — نسألكم لها الدعاء بالرحمة والمغفرة.', help: 'تريد مساعدة في إنشاء مشروع مماثل أو في الكود؟ تواصل مع صاحب المشروع', home: '/',
    cols: [['تصفّح', [['القرآن', '/quran'], ['الصلاة والأذان', '/prayer'], ['الأذكار', '/adhkar'], ['المعرفة', '/knowledge']]], ['المزيد', [['الأدوات', '/tools'], ['إضافة كروم', '/extension'], ['الصدقة الجارية', '/sadaqah'], ['الإهداء', '/dedication'], ['English', '/en'], ['اردو', '/ur'], ['Türkçe', '/tr'], ['Indonesia', '/id']]], ['عن الموقع', [['حسابي', '/account'], ['الأسرة والأطفال', '/family'], ['المصادر والتراخيص', '/sources'], ['كيف نتحقق', '/verify'], ['تقرير الشفافية', '/transparency'], ['للمطوّرين', '/developers'], ['الخصوصية والشروط', '/privacy'], ['الكود المفتوح', 'https://github.com/Abdeneoo/noorliummi']]]] as [string, [string, string][]][],
    bottom: 'مجاني بلا إعلانات · الحساب اختياري · مفتوح المصدر', report: 'بلّغ عن خطأ في هذه الصفحة', built: 'تم إنشاؤه بواسطة' },
  en: { tag: 'A light that never fades, a legacy that never ends', dua: 'Sadaqah jariyah for the founder’s mother, Amal Magdy Mounir — please remember her in your prayers.', help: 'Want help building a similar project or with the code? Contact the founder', home: '/en',
    cols: [['Browse', [['Quran', '/en/quran'], ['Prayer & Adhan', '/en/prayer'], ['Adhkar', '/en/adhkar'], ['Knowledge', '/en/knowledge']]], ['More', [['All sections', '/en/sections'], ['Tools', '/en/tools'], ['Chrome extension (Arabic)', '/extension'], ['Sadaqah Jariyah', '/en/sadaqah'], ['Athar pages', '/en/athar'], ['Dedication', '/en/dedication'], ['العربية', '/'], ['اردو', '/ur'], ['Türkçe', '/tr'], ['Bahasa Indonesia', '/id']]], ['About', [['My account (Arabic)', '/account'], ['Family & children (Arabic)', '/family'], ['Sources & licences', '/en/sources'], ['How we verify (Arabic)', '/verify'], ['Transparency report (Arabic)', '/transparency'], ['For developers (Arabic)', '/developers'], ['Privacy & terms', '/en/privacy'], ['Open source code', 'https://github.com/Abdeneoo/noorliummi']]]] as [string, [string, string][]][],
    bottom: 'Free, no ads · accounts optional · Open source', report: 'Report a mistake on this page', built: 'Built by' },
  tr: { tag: 'Hiç sönmeyen bir nur, hiç kesilmeyen bir eser', dua: INTL.tr.ded, help: 'Benzer bir proje ya da kod için yardım mı istiyorsunuz? Kurucuyla iletişime geçin', home: '/tr', report: 'Bu sayfadaki bir hatayı bildirin', built: 'Geliştiren',
    cols: [['Göz at', [['Kur\'an', '/tr/quran'], ['Namaz ve Ezan', '/tr/prayer'], ['Zikirler', '/tr/adhkar'], ['Tüm bölümler', '/tr/sections']]], ['Daha fazla', [['Araçlar (İngilizce)', '/en/tools'], ['Sadaka-i Cariye (İngilizce)', '/en/sadaqah'], ...[['العربية', '/'], ['English', '/en'], ['Türkçe', '/tr'], ['Bahasa Indonesia', '/id'], ['اردو', '/ur']].filter(([, h]) => h !== '/tr')]], ['Hakkında', [['Hesabım', '/account'], ['Kaynaklar ve lisanslar (İngilizce)', '/en/sources'], ['Gizlilik ve şartlar (İngilizce)', '/en/privacy'], ['Açık kaynak kod', 'https://github.com/Abdeneoo/noorliummi']]]] as [string, [string, string][]][],
    bottom: 'Ücretsiz, reklamsız · hesap isteğe bağlı · açık kaynak' },
  id: { tag: 'Cahaya yang tak pernah padam, jejak yang tak pernah putus', dua: INTL.id.ded, help: 'Ingin bantuan membuat proyek serupa atau soal kode? Hubungi pendirinya', home: '/id', report: 'Laporkan kesalahan di halaman ini', built: 'Dibuat oleh',
    cols: [['Jelajahi', [['Al-Qur\'an', '/id/quran'], ['Salat & Azan', '/id/prayer'], ['Zikir', '/id/adhkar'], ['Semua bagian', '/id/sections']]], ['Lainnya', [['Alat (bahasa Inggris)', '/en/tools'], ['Sedekah Jariyah (bahasa Inggris)', '/en/sadaqah'], ...[['العربية', '/'], ['English', '/en'], ['Türkçe', '/tr'], ['Bahasa Indonesia', '/id'], ['اردو', '/ur']].filter(([, h]) => h !== '/id')]], ['Tentang', [['Akun saya', '/account'], ['Sumber & lisensi (bahasa Inggris)', '/en/sources'], ['Privasi & ketentuan (bahasa Inggris)', '/en/privacy'], ['Kode sumber terbuka', 'https://github.com/Abdeneoo/noorliummi']]]] as [string, [string, string][]][],
    bottom: 'Gratis, tanpa iklan · akun opsional · sumber terbuka' },
  ur: { tag: 'ایسا نور جو کبھی نہ بجھے، ایسا اثر جو کبھی ختم نہ ہو', dua: INTL.ur.ded, help: 'ایسا ہی منصوبہ بنانے یا کوڈ میں مدد چاہیے؟ بانی سے رابطہ کریں', home: '/ur', report: 'اس صفحے میں غلطی کی اطلاع دیں', built: 'تیار کردہ',
    cols: [['دیکھیں', [['قرآن', '/ur/quran'], ['نماز اور اذان', '/ur/prayer'], ['اذکار', '/ur/adhkar'], ['تمام حصے', '/ur/sections']]], ['مزید', [['ٹولز (انگریزی)', '/en/tools'], ['صدقۂ جاریہ (انگریزی)', '/en/sadaqah'], ...[['العربية', '/'], ['English', '/en'], ['Türkçe', '/tr'], ['Bahasa Indonesia', '/id'], ['اردو', '/ur']].filter(([, h]) => h !== '/ur')]], ['تعارف', [['میرا اکاؤنٹ', '/account'], ['ماخذ اور لائسنس (انگریزی)', '/en/sources'], ['رازداری اور شرائط (انگریزی)', '/en/privacy'], ['اوپن سورس کوڈ', 'https://github.com/Abdeneoo/noorliummi']]]] as [string, [string, string][]][],
    bottom: 'مفت، اشتہارات کے بغیر · اکاؤنٹ اختیاری · اوپن سورس' },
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
        <nav className="foot-cols" aria-label={c.cols[0][0]}>
          {c.cols.map(([h, links]) => (
            <div key={h}><p className="foot-h">{h}</p><ul>{links.map(([l, href]) => <li key={href}>{href.startsWith('http') ? <a href={href} rel="noopener">{l}</a> : <Link href={href} lang={({ English: 'en', 'العربية': 'ar', 'Türkçe': 'tr', 'Bahasa Indonesia': 'id', 'اردو': 'ur' } as Record<string, string>)[l]}>{l}</Link>}</li>)}</ul></div>
          ))}
        </nav>
      </div>
      <div className="wrap foot-bottom"><span>{c.bottom}</span><span><ReportLink label={c.report} /></span><span className="foot-credit">{c.built} <a href="https://adpilots.agency/" target="_blank" rel="noopener">AdPilots</a></span><span>{`© ${new Date().getFullYear()} ${lang === 'ar' ? 'نور لأمي' : 'Noor Li Ummi'}`}</span></div>
    </footer>
  );
}
