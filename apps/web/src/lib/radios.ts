/** Live Quran radio: the broadcasters' own official players. Their streams are not embeddable on other sites (Maspero's
 *  Dailymotion player answers 403 off maspero.eg; Saudi Radio+ uses signed links), so the site opens the official player
 *  in a small window and never relays or records the stream. Checked 2026-11-29. */
export const RADIOS = [
  { id: 'cairo', ar: 'إذاعة القرآن الكريم من القاهرة', en: 'Holy Quran Radio, Cairo', by: 'الهيئة الوطنية للإعلام (ماسبيرو)', since: 'منذ ١٩٦٤', about: 'أول إذاعة متخصصة للقرآن الكريم في العالم: تلاوات كبار قرّاء مصر، والمصحف المرتل والمجود، وبرامج التفسير والفتاوى.', url: 'https://www.maspero.eg/stream/7' },
  { id: 'saudi', ar: 'إذاعة القرآن الكريم السعودية', en: 'Holy Quran Radio, Saudi Arabia', by: 'هيئة الإذاعة والتلفزيون (Saudi Radio+)', since: 'منذ ١٣٩٣هـ', about: 'تلاوات أئمة الحرمين وكبار القرّاء، ودروس العلماء والبرامج العلمية، من الرياض ومكة المكرمة.', url: 'https://radioplus.sba.sa/channel/4' },
] as const;
