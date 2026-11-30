/** Every main section of the site, grouped, so each one has a door from the home page, the «المزيد» sheet and /sections. */
import { lp, type UiLang, type XLang } from './i18n';
export type Lang = UiLang;
export interface Sec { href: string; icon: string; title: string; desc?: string }
export interface SecGroup { id: string; title: string; items: Sec[] }

export const SECTIONS: Record<'ar' | 'en', SecGroup[]> = {
  ar: [
    { id: 'daily', title: 'عبادتك اليومية', items: [
      { href: '/quran', icon: 'quran', title: 'القرآن الكريم', desc: 'المصحف والتلاوة والتفسير' },
      { href: '/prayer', icon: 'prayer', title: 'الصلاة والأذان', desc: 'المواقيت والقبلة والأذان' },
      { href: '/adhkar', icon: 'adhkar', title: 'الأذكار', desc: 'الصباح والمساء وكل حال' },
      { href: '/duas', icon: 'heart', title: 'الأدعية', desc: 'من القرآن والسنة' },
      { href: '/tasbeeh', icon: 'adhkar', title: 'المسبحة' },
      { href: '/today', icon: 'clock', title: 'يومي مع الله', desc: 'ملخص يومك: الصلوات والأذكار وما قرأت' },
      { href: '/wird', icon: 'book', title: 'وِردي اليومي', desc: 'خطة قراءة القرآن ومتابعة ختمتك' },
    ] },
    { id: 'taharah', title: 'الطهارة', items: [
      { href: '/ghusl', icon: 'drop', title: 'الغسل من الجنابة', desc: 'صفته وموجباته وأحكامه' },
      { href: '/fiqh/taharah/5', icon: 'drop', title: 'الوضوء' },
      { href: '/fiqh/taharah/8', icon: 'drop', title: 'التيمم' },
      { href: '/fiqh/taharah/10', icon: 'drop', title: 'الحيض والنفاس' },
      { href: '/wudu', icon: 'child', title: 'كيف أتوضأ؟', desc: 'بالرسوم خطوة بخطوة' },
    ] },
    { id: 'seasons', title: 'المناسك والمواسم', items: [
      { href: '/umrah', icon: 'kaaba', title: 'العمرة', desc: 'خطوة بخطوة مع عدّاد الأشواط' },
      { href: '/hajj', icon: 'kaaba', title: 'الحج', desc: 'أيام الحج ومناسكه' },
      { href: '/ramadan', icon: 'moon', title: 'رمضان', desc: 'الإمساكية ومجالس الشهر' },
      { href: '/travel', icon: 'map', title: 'حقيبة المسافر' },
      { href: '/calendar', icon: 'calendar', title: 'التقويم والمواسم' },
    ] },
    { id: 'listen', title: 'استمع', items: [
      { href: '/reciters', icon: 'headphones', title: 'القرّاء', desc: 'تلاوات وأدعية بأصواتهم' },
      { href: '/mushafs', icon: 'quran', title: 'المصاحف المرتلة' },
      { href: '/duas/audio', icon: 'play', title: 'المكتبة الصوتية' },
      { href: '/radio', icon: 'live', title: 'الإذاعة', desc: 'قرآن متواصل على مدار الساعة' },
      { href: '/live', icon: 'live', title: 'البث المباشر من الحرمين' },
      { href: '/series', icon: 'play', title: 'السلاسل المرئية' },
      { href: '/lessons', icon: 'headphones', title: 'الدروس والمحاضرات' },
    ] },
    { id: 'learn', title: 'تعلّم', items: [
      { href: '/tafsir', icon: 'tafsir', title: 'التفسير' },
      { href: '/hadith', icon: 'hadith', title: 'كتب الحديث' },
      { href: '/hadeeth', icon: 'hadith', title: 'أحاديث مشروحة' },
      { href: '/fiqh', icon: 'book', title: 'الفقه' },
      { href: '/library/qisas', icon: 'book', title: 'قصص الأنبياء' },
      { href: '/library/fusul', icon: 'book', title: 'السيرة النبوية' },
      { href: '/library/lataif', icon: 'calendar', title: 'لطائف المعارف', desc: 'وظائف مواسم العام — ابن رجب' },
      { href: '/books', icon: 'knowledge', title: 'الكتب' },
      { href: '/names', icon: 'names', title: 'أسماء الله الحسنى' },
      { href: '/translations', icon: 'globe', title: 'ترجمات القرآن' },
      { href: '/gharib', icon: 'words', title: 'غريب القرآن' },
      { href: '/asbab', icon: 'tafsir', title: 'أسباب النزول', desc: 'السيوطي والواحدي' },
    ] },
    { id: 'care', title: 'لك ولأهلك', items: [
      { href: '/ruqyah', icon: 'shield', title: 'الرقية الشرعية' },
      { href: '/patient', icon: 'heart', title: 'وضع المريض' },
      { href: '/family', icon: 'child', title: 'ركن الأطفال' },
      { href: '/sakina', icon: 'moon', title: 'السكينة' },
    ] },
    { id: 'sadaqah', title: 'صدقة جارية', items: [
      { href: '/athar', icon: 'sadaqah', title: 'صفحة أثر', desc: 'صفحة مُهداة لمن تحب' },
      { href: '/khatma', icon: 'quran', title: 'أهدِ ختمة' },
      { href: '/sadaqah', icon: 'sadaqah', title: 'الصدقة الجارية' },
    ] },
    { id: 'tools', title: 'أدوات', items: [
      { href: '/hifz', icon: 'hifz', title: 'الحفظ والمراجعة' },
      { href: '/mosques', icon: 'mosque', title: 'المساجد القريبة' },
      { href: '/zakat', icon: 'tools', title: 'حاسبة الزكاة' },
      { href: '/inheritance', icon: 'tools', title: 'حاسبة المواريث' },
      { href: '/search', icon: 'compass', title: 'البحث' },
      { href: '/apps', icon: 'phone', title: 'التطبيق والإضافة' },
    ] },
  ],
  en: [
    { id: 'daily', title: 'Every day', items: [
      { href: '/en/quran', icon: 'quran', title: 'The Quran' },
      { href: '/en/prayer', icon: 'prayer', title: 'Prayer & Adhan' },
      { href: '/en/adhkar', icon: 'adhkar', title: 'Adhkar' },
      { href: '/en/duas', icon: 'heart', title: 'Duas' },
      { href: '/en/ghusl', icon: 'drop', title: 'Ghusl' },
      { href: '/en/tasbeeh', icon: 'adhkar', title: 'Tasbeeh' },
      { href: '/en/today', icon: 'clock', title: 'My day' },
    ] },
    { id: 'seasons', title: 'Rites & seasons', items: [
      { href: '/en/umrah', icon: 'kaaba', title: 'Umrah', desc: 'Step by step, with a lap counter' },
      { href: '/en/ramadan', icon: 'moon', title: 'Ramadan' },
      { href: '/en/travel', icon: 'map', title: 'Travel kit' },
    ] },
    { id: 'listen', title: 'Listen', items: [
      { href: '/en/reciters', icon: 'headphones', title: 'Reciters' },
      { href: '/en/playlists', icon: 'play', title: 'Playlists' },
      { href: '/en/lessons', icon: 'headphones', title: 'Audio lessons' },
      { href: '/mushafs', icon: 'quran', title: 'Full Quran recitations' },
    ] },
    { id: 'more', title: 'More', items: [
      { href: '/en/knowledge', icon: 'knowledge', title: 'Knowledge' },
      { href: '/en/names', icon: 'names', title: 'Names of Allah' },
      { href: '/en/patient', icon: 'heart', title: 'Patient mode' },
      { href: '/en/sadaqah', icon: 'sadaqah', title: 'Sadaqah Jariyah' },
      { href: '/athar', icon: 'sadaqah', title: 'Athar memorial page (Arabic)' },
      { href: '/en/hifz', icon: 'hifz', title: 'Memorisation' },
      { href: '/en/tools', icon: 'tools', title: 'Tools' },
    ] },
  ],
};

/** Turkish, Indonesian and Urdu: the English list with translated names. Sections that exist only in English say so. */
const XT: Record<XLang, { groups: Record<string, string>; t: Record<string, string>; en: string; fiqh: string }> = {
  tr: { en: 'İngilizce', fiqh: 'Fıkıh: taharet ve namaz', groups: { daily: 'Her gün', seasons: 'İbadetler ve mevsimler', listen: 'Dinle', more: 'Daha fazla' },
    t: { '/en/quran': "Kur'an-ı Kerim", '/en/prayer': 'Namaz ve Ezan', '/en/adhkar': 'Zikirler', '/en/duas': 'Dualar', '/en/ghusl': 'Gusül', '/en/tasbeeh': 'Tesbih', '/en/today': 'Günüm',
      '/en/umrah': 'Umre', '/en/ramadan': 'Ramazan', '/en/travel': 'Yolculuk', '/en/reciters': 'Kâriler', '/en/playlists': 'Çalma listeleri', '/en/lessons': 'Sesli dersler', '/mushafs': "Tam Kur'an tilavetleri",
      '/en/knowledge': 'İlim', '/en/names': "Allah'ın isimleri", '/en/patient': 'Hasta modu', '/en/sadaqah': 'Sadaka-i Cariye', '/athar': 'Eser sayfası', '/en/hifz': 'Hıfz', '/en/tools': 'Araçlar' } },
  id: { en: 'bahasa Inggris', fiqh: 'Fikih: bersuci dan salat', groups: { daily: 'Setiap hari', seasons: 'Ibadah & musim', listen: 'Dengarkan', more: 'Lainnya' },
    t: { '/en/quran': "Al-Qur'an", '/en/prayer': 'Salat & Azan', '/en/adhkar': 'Zikir', '/en/duas': 'Doa', '/en/ghusl': 'Mandi wajib', '/en/tasbeeh': 'Tasbih', '/en/today': 'Hariku',
      '/en/umrah': 'Umrah', '/en/ramadan': 'Ramadan', '/en/travel': 'Perjalanan', '/en/reciters': 'Qari', '/en/playlists': 'Daftar putar', '/en/lessons': 'Kajian audio', '/mushafs': "Murattal Al-Qur'an lengkap",
      '/en/knowledge': 'Ilmu', '/en/names': 'Asmaul Husna', '/en/patient': 'Mode pasien', '/en/sadaqah': 'Sedekah Jariyah', '/athar': 'Halaman atsar', '/en/hifz': 'Hafalan', '/en/tools': 'Alat' } },
  ur: { en: 'انگریزی', fiqh: 'فقہ: وضو اور نماز', groups: { daily: 'روزانہ', seasons: 'عبادات اور موسم', listen: 'سنیں', more: 'مزید' },
    t: { '/en/quran': 'قرآن مجید', '/en/prayer': 'نماز اور اذان', '/en/adhkar': 'اذکار', '/en/duas': 'دعائیں', '/en/ghusl': 'غسل', '/en/tasbeeh': 'تسبیح', '/en/today': 'میرا دن',
      '/en/umrah': 'عمرہ', '/en/ramadan': 'رمضان', '/en/travel': 'سفر', '/en/reciters': 'قراء', '/en/playlists': 'پلے لسٹس', '/en/lessons': 'آڈیو دروس', '/mushafs': 'مکمل قرآن کی تلاوتیں',
      '/en/knowledge': 'علم', '/en/names': 'اللہ کے نام', '/en/patient': 'مریض موڈ', '/en/sadaqah': 'صدقۂ جاریہ', '/athar': 'اثر صفحہ', '/en/hifz': 'حفظ', '/en/tools': 'ٹولز' } },
};
export function sectionsFor(l: Lang): SecGroup[] {
  if (l === 'ar' || l === 'en') return SECTIONS[l];
  const x = XT[l];
  return SECTIONS.en.map((g) => ({ id: g.id, title: x.groups[g.id] ?? g.title, items: g.items.map((it) => {
    const neutral = it.href.startsWith('/en') ? it.href.slice(3) : it.href; const href = it.href.startsWith('/en') ? lp(l, neutral) : it.href;
    const native = href.startsWith(`/${l}`);
    return { href, icon: it.icon, title: x.t[it.href] ?? it.title, desc: native ? undefined : x.en };
  }).concat(g.id === 'seasons' ? [{ href: `/${l}/fiqh`, icon: 'hadith', title: x.fiqh, desc: undefined }] : []) }));
}
