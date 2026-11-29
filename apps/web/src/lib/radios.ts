/** Live Quran radio: the broadcasters' own official players. Their streams are not open for other sites (misrquran.gov.eg
 *  serves AES-128 encrypted HLS for its own player; Saudi Radio+ hands out signed links after a device registration), so the site opens the official player
 *  in a small window and never relays or records the stream. Checked 2026-11-29. */
export const RADIOS = [
  { id: 'cairo', ar: 'إذاعة القرآن الكريم من القاهرة', en: 'Holy Quran Radio, Cairo', by: 'الهيئة الوطنية للإعلام (ماسبيرو)', since: 'منذ ١٩٦٤', about: 'أول إذاعة متخصصة للقرآن الكريم في العالم: تلاوات كبار قرّاء مصر، والمصحف المرتل والمجود، وبرامج التفسير والفتاوى.', url: 'https://misrquran.gov.eg/' },
  { id: 'saudi', ar: 'إذاعة القرآن الكريم السعودية', en: 'Holy Quran Radio, Saudi Arabia', by: 'هيئة الإذاعة والتلفزيون (Saudi Radio+)', since: 'منذ ١٣٩٣هـ', about: 'تلاوات أئمة الحرمين وكبار القرّاء، ودروس العلماء والبرامج العلمية، من الرياض ومكة المكرمة.', url: 'https://radioplus.sba.sa/ar/live/4' },
] as const;
