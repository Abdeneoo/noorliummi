// Turkish, Indonesian and Urdu for the popup's main screen and the notifications. The settings panel stays Arabic/English.
// Interface wording awaits review by native speakers; dhikr texts are always shown in Arabic as published.
export const XL = ['tr', 'id', 'ur'];
export const PN = {
  tr: { fajr: 'İmsak', sunrise: 'Güneş', dhuhr: 'Öğle', asr: 'İkindi', maghrib: 'Akşam', isha: 'Yatsı' },
  id: { fajr: 'Subuh', sunrise: 'Terbit', dhuhr: 'Zuhur', asr: 'Asar', maghrib: 'Magrib', isha: 'Isya' },
  ur: { fajr: 'فجر', sunrise: 'طلوع', dhuhr: 'ظہر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء' },
};
const EN_PN = { Fajr: 'fajr', Sunrise: 'sunrise', Dhuhr: 'dhuhr', Asr: 'asr', Maghrib: 'maghrib', Isha: 'isha' };
const FIXED = {
  tr: { 'Dhikr break — 30 seconds': 'Zikir molası — 30 saniye', 'Adhan muted for your meeting.': 'Toplantınız için ezan sessize alındı.', 'Prayer soon': 'Namaz vakti yaklaşıyor', 'Duha prayer': 'Kuşluk namazı', 'Its time has begun.': 'Vakti girdi.', 'Last third of the night': 'Gecenin son üçte biri', 'A time for night prayer and dua.': 'Gece namazı ve dua vakti.', Remembrance: 'Zikir', 'Daily wird': 'Günlük vird', 'Voluntary fast tomorrow': 'Yarın nafile oruç', 'Tomorrow is Monday.': 'Yarın pazartesi.', 'Tomorrow is Thursday.': 'Yarın perşembe.', 'Tomorrow is one of the white days (13–15).': 'Yarın eyyâm-ı bîd’den (13–15) biri.', Friday: 'Cuma', 'Surat al-Kahf': 'Kehf Suresi' },
  id: { 'Dhikr break — 30 seconds': 'Jeda zikir — 30 detik', 'Adhan muted for your meeting.': 'Azan dibisukan selama rapat Anda.', 'Prayer soon': 'Waktu salat segera tiba', 'Duha prayer': 'Salat Duha', 'Its time has begun.': 'Waktunya telah masuk.', 'Last third of the night': 'Sepertiga malam terakhir', 'A time for night prayer and dua.': 'Waktu untuk salat malam dan doa.', Remembrance: 'Zikir', 'Daily wird': 'Wirid harian', 'Voluntary fast tomorrow': 'Puasa sunah besok', 'Tomorrow is Monday.': 'Besok hari Senin.', 'Tomorrow is Thursday.': 'Besok hari Kamis.', 'Tomorrow is one of the white days (13–15).': 'Besok salah satu ayyamul bidh (13–15).', Friday: 'Jumat', 'Surat al-Kahf': 'Surah Al-Kahf' },
  ur: { 'Dhikr break — 30 seconds': 'ذکر کا وقفہ — 30 سیکنڈ', 'Adhan muted for your meeting.': 'آپ کی میٹنگ کی وجہ سے اذان خاموش ہے۔', 'Prayer soon': 'نماز کا وقت قریب ہے', 'Duha prayer': 'نمازِ چاشت', 'Its time has begun.': 'اس کا وقت شروع ہو گیا۔', 'Last third of the night': 'رات کا آخری تہائی', 'A time for night prayer and dua.': 'تہجد اور دعا کا وقت۔', Remembrance: 'ذکر', 'Daily wird': 'روزانہ کا ورد', 'Voluntary fast tomorrow': 'کل نفلی روزہ', 'Tomorrow is Monday.': 'کل پیر ہے۔', 'Tomorrow is Thursday.': 'کل جمعرات ہے۔', 'Tomorrow is one of the white days (13–15).': 'کل ایامِ بیض (13–15) میں سے ہے۔', Friday: 'جمعہ', 'Surat al-Kahf': 'سورۃ الکہف' },
};
/** Translates an English notification string into tr/id/ur; anything unknown (e.g. Arabic dhikr) is returned as is. */
export function xt(lang, str) {
  if (!XL.includes(lang) || typeof str !== 'string') return str;
  if (FIXED[lang][str]) return FIXED[lang][str];
  const n = (e) => PN[lang][EN_PN[e]] ?? e;
  let m = /^Time for (\w+)$/.exec(str); if (m) return { tr: `${n(m[1])} vakti`, id: `Waktu ${n(m[1])}`, ur: `${n(m[1])} کا وقت` }[lang];
  m = /^(\d+) min to (\w+)$/.exec(str); if (m) return { tr: `${n(m[2])} vaktine ${m[1]} dk`, id: `${m[1]} menit menuju ${n(m[2])}`, ur: `${n(m[2])} میں ${m[1]} منٹ` }[lang];
  m = /^(\d+) of (\d+) pages today\. Continue\?$/.exec(str); if (m) return { tr: `Bugün ${m[1]}/${m[2]} sayfa. Devam edelim mi?`, id: `Hari ini ${m[1]} dari ${m[2]} halaman. Lanjutkan?`, ur: `آج ${m[2]} میں سے ${m[1]} صفحات۔ جاری رکھیں؟` }[lang];
  m = /^(Fajr|Sunrise|Dhuhr|Asr|Maghrib|Isha) in (.+)$/.exec(str); if (m) return `${n(m[1])} — ${m[2]}`;
  return str;
}
/** First-run language from the browser: Arabic, Turkish, Indonesian, Urdu, else English. */
export function browserLang() {
  const l = (globalThis.navigator?.language || 'ar').toLowerCase().split('-')[0];
  return l === 'ar' || XL.includes(l) ? l : 'en';
}
