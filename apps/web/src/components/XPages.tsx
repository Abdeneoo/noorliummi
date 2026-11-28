import Link from 'next/link';
import { notFound } from 'next/navigation';
import PrayerCard from './PrayerCard';
import HomeCover from './HomeCover';
import SectionsGrid from './SectionsGrid';
import AppsPanel from './AppsPanel';
import Reveal from './Reveal';
import Tasbeeh from './Tasbeeh';
import MonthTimes from './MonthTimes';
import DhikrList from './DhikrList';
import AdhkarTranslation from './AdhkarTranslation';
import { Hub } from './Tiles';
import { ContinueReading, TodayAdhkar } from './HomeWidgets';
import { ADHKAR, loadAdhkar } from '@/lib/adhkar';
import { adhkarTranslations } from '@/lib/adhkar-tr';
import type { XLang } from '@/lib/i18n';

/** Turkish, Indonesian and Urdu pages built from the shared components. Interface wording awaits review by native speakers. */
type P = { sections: string; allTools: string; prayerEyebrow: string; prayerTitle: string; prayerIntro: string; times: [string, string]; adhan: [string, string]; mosques: [string, string]; adhanDhikr: [string, string]; after: [string, string];
  timesTitle: string; adhkarTitle: string; adhkarIntro: string; chapters: string; allCh: string; arabic: string; arabicNote: string; secIntro: string; enNote: string; trLabels: [string, string, string, string] };
export const XP: Record<XLang, P> = {
  tr: { sections: 'Bölümler', allTools: 'Tüm bölümler', prayerEyebrow: 'Namaz ve Ezan', prayerTitle: 'Namaz vakitleri ve ezan', prayerIntro: 'Vakitler konumunuza veya şehrinize göre cihazınızda hesaplanır; konumunuz hiçbir sunucuya gönderilmez.',
    times: ['Aylık takvim ve kıble', 'Bütün ay ve kıble pusulası.'], adhan: ['Ezan ayarları', 'Ezan sesini seçin ve bildirimleri açın (İngilizce).'], mosques: ['Yakındaki camiler', 'OpenStreetMap’ten en yakın camiler (İngilizce).'], adhanDhikr: ['Ezan zikirleri', 'Ezanı duyunca söylenenler.'], after: ['Namazdan sonra', 'Selamdan sonraki zikirler.'],
    timesTitle: 'Aylık namaz vakitleri ve kıble', adhkarTitle: 'Zikirler — Hısnul-Müslim', adhkarIntro: 'Saîd b. Ali b. Vehf el-Kahtânî. Türkçe tercüme: İsmail Yaşa, gözden geçiren: Muhammed Müslim Şahin (IslamHouse).', chapters: 'bölüm', allCh: 'Tüm bölümler',
    arabic: 'Arapça metin, sayaç ve ses kaydıyla', arabicNote: 'Her zikri Arapça okuyup sayabilir ve kaydını dinleyebilirsiniz.', secIntro: 'İhtiyacınız olanı seçin. Henüz Türkçesi olmayan bölümler İngilizce açılır.', enNote: 'İngilizce', trLabels: ['Bu bölümün tercümesi:', 'Gizle', 'IslamHouse', 'Arapça metin baskıya göre bizim nüshamızdan biraz farklı olabilir.'] },
  id: { sections: 'Bagian', allTools: 'Semua bagian', prayerEyebrow: 'Salat & Azan', prayerTitle: 'Jadwal salat dan azan', prayerIntro: 'Jadwal dihitung di perangkat Anda dari lokasi atau kota Anda; lokasi Anda tidak pernah dikirim ke server.',
    times: ['Jadwal bulanan & kiblat', 'Sebulan penuh, dan kompas kiblat.'], adhan: ['Pengaturan azan', 'Pilih suara azan dan aktifkan notifikasi (bahasa Inggris).'], mosques: ['Masjid terdekat', 'Masjid terdekat dari OpenStreetMap (bahasa Inggris).'], adhanDhikr: ['Zikir azan', 'Yang diucapkan saat mendengar azan.'], after: ['Setelah salat', 'Zikir setelah salam.'],
    timesTitle: 'Jadwal salat bulanan dan kiblat', adhkarTitle: 'Zikir — Hisnul Muslim', adhkarIntro: 'Karya Sa’id bin Ali bin Wahf Al-Qahthani. Terjemahan Indonesia: Mahrus Ali (IslamHouse).', chapters: 'bab', allCh: 'Semua bab',
    arabic: 'Teks Arab dengan penghitung dan rekaman', arabicNote: 'Baca setiap zikir dalam bahasa Arab, hitung, dan dengarkan rekamannya.', secIntro: 'Pilih yang Anda butuhkan. Bagian yang belum tersedia dalam bahasa Indonesia terbuka dalam bahasa Inggris.', enNote: 'bahasa Inggris', trLabels: ['Terjemahan bab ini:', 'Sembunyikan', 'IslamHouse', 'Lafaz teks Arab bisa sedikit berbeda dari naskah kami sesuai edisinya.'] },
  ur: { sections: 'حصے', allTools: 'تمام حصے', prayerEyebrow: 'نماز اور اذان', prayerTitle: 'نماز کے اوقات اور اذان', prayerIntro: 'اوقات آپ کے مقام یا شہر کے مطابق آپ کی ڈیوائس پر نکالے جاتے ہیں؛ آپ کا مقام کسی سرور کو نہیں بھیجا جاتا۔',
    times: ['ماہانہ جدول اور قبلہ', 'پورا مہینہ اور قبلہ نما۔'], adhan: ['اذان کی ترتیبات', 'اذان کی آواز منتخب کریں اور اطلاعات فعال کریں (انگریزی)۔'], mosques: ['قریبی مساجد', 'OpenStreetMap سے قریب ترین مساجد (انگریزی)۔'], adhanDhikr: ['اذان کے اذکار', 'اذان سن کر کیا کہیں۔'], after: ['نماز کے بعد', 'سلام کے بعد کے اذکار۔'],
    timesTitle: 'ماہانہ اوقاتِ نماز اور قبلہ', adhkarTitle: 'اذکار — حصن المسلم', adhkarIntro: 'از سعید بن علی بن وہف القحطانی۔ اردو ترجمہ: IslamHouse (حصن المسلم، اصدار 4.0)۔', chapters: 'باب', allCh: 'تمام ابواب',
    arabic: 'عربی متن، کاؤنٹر اور ریکارڈنگ کے ساتھ', arabicNote: 'ہر ذکر عربی میں پڑھیں، گنیں اور اس کی ریکارڈنگ سنیں۔', secIntro: 'جو چاہیے منتخب کریں۔ جو حصے ابھی اردو میں نہیں وہ انگریزی میں کھلتے ہیں۔', enNote: 'انگریزی', trLabels: ['اس باب کا ترجمہ:', 'چھپائیں', 'IslamHouse', 'ایڈیشن کے لحاظ سے عربی متن کے الفاظ ہمارے نسخے سے کچھ مختلف ہو سکتے ہیں۔'] },
};

export function XHome({ lang }: { lang: XLang }) {
  const t = XP[lang];
  return (
    <>
      <HomeCover lang={lang} />
      <div className="lift reveal"><PrayerCard lang={lang} /></div>
      <div className="duo section reveal"><ContinueReading lang={lang} /><TodayAdhkar lang={lang} /></div>
      <div className="section reveal tas-home"><Tasbeeh lang={lang} /></div>
      <section className="section reveal" aria-labelledby="sections-title">
        <div className="section-head"><h2 id="sections-title">{t.sections}</h2><Link href={`/${lang}/sections`}>{t.allTools}</Link></div>
        <SectionsGrid lang={lang} />
      </section>
      <div className="section"><AppsPanel lang={lang} /></div>
      <Reveal />
    </>
  );
}
export function XPrayer({ lang }: { lang: XLang }) {
  const t = XP[lang];
  return (
    <Hub eyebrow={t.prayerEyebrow} title={t.prayerTitle} intro={t.prayerIntro} items={[
      { href: `/${lang}/times`, icon: 'calendar', title: t.times[0], desc: t.times[1] },
      { href: '/en/adhan', icon: 'bell', title: t.adhan[0], desc: t.adhan[1] },
      { href: '/en/mosques', icon: 'mosque', title: t.mosques[0], desc: t.mosques[1] },
      { href: `/${lang}/adhkar/15`, icon: 'adhkar', title: t.adhanDhikr[0], desc: t.adhanDhikr[1] },
      { href: `/${lang}/adhkar/25`, icon: 'adhkar', title: t.after[0], desc: t.after[1] },
    ]}><PrayerCard lang={lang} /></Hub>
  );
}
export function XTimes({ lang }: { lang: XLang }) {
  return <article style={{ maxWidth: 820, margin: '24px auto' }}><h1>{XP[lang].timesTitle}</h1><MonthTimes lang={lang} /></article>;
}
export function XAdhkar({ lang }: { lang: XLang }) {
  const t = XP[lang];
  return (
    <>
      <div className="hero" style={{ paddingBottom: 20 }}><h1>{t.adhkarTitle}</h1><p>{t.adhkarIntro}</p></div>
      <ul className="surah-list">
        {ADHKAR.map((c) => { const tr = adhkarTranslations(c.id)[lang]; return <li key={c.id}><Link href={`/${lang}/adhkar/${c.id}`}><span className="num">{c.id}</span> <span>{tr ? <>{tr.title} <small lang="ar" dir="rtl" className="muted">{c.title}</small></> : <span lang="ar" dir="rtl">{c.title}</span>}</span> <small>{c.count}</small></Link></li>; })}
      </ul>
    </>
  );
}
export async function XAdhkarCh({ lang, id }: { lang: XLang; id: number }) {
  const c = ADHKAR.find((x) => x.id === id); if (!c) notFound();
  const t = XP[lang]; const tr = adhkarTranslations(id); const data = await loadAdhkar(id);
  return (
    <article style={{ maxWidth: 760, margin: '24px auto' }}>
      <h1>{tr[lang]?.title ?? <span lang="ar" dir="rtl">{c.title}</span>}</h1>
      {tr[lang] && <p lang="ar" dir="rtl" className="muted">{c.title}</p>}
      <AdhkarTranslation data={tr} initial={lang} labels={t.trLabels} />
      <section className="section"><h2>{t.arabic}</h2><p className="note">{t.arabicNote}</p>
        <DhikrList catId={id} items={data.items} lang={lang} /></section>
      <nav className="pager"><Link className="btn ghost" href={`/${lang}/adhkar`}>{t.allCh}</Link><Link className="btn ghost" href={`/adhkar/${id}`} lang="ar">العربية</Link></nav>
    </article>
  );
}
export function XSections({ lang }: { lang: XLang }) {
  return <article><header className="page-head"><h1>{XP[lang].allTools}</h1><p>{XP[lang].secIntro}</p></header><SectionsGrid lang={lang} /></article>;
}
