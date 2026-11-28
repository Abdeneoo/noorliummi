'use client';
import Link from 'next/link';
import { logDay } from '@/lib/daylog';
import { useEffect, useState } from 'react';
import { SURAHS, arDigits } from '@/lib/quran';
import Icon from './Icon';
import { ayat } from '@/lib/arnum';

import { lp, type UiLang } from '@/lib/i18n';
type Lang = UiLang;
const W: Record<Exclude<Lang, 'ar'>, { quran: string; cont: string; surah: (n: number, a: number) => string; go: string; all: string; start: string; startD: string; fatiha: string; today: string; from: string; begin: string; sets: Record<'morning' | 'evening' | 'sleep' | 'salah', string> }> = {
  en: { quran: 'The Holy Quran', cont: 'Continue reading', surah: (n, a) => `Surah ${n} · ${a} ayat`, go: 'Continue', all: 'All surahs', start: 'Start reading', startD: 'The full Quran in Uthmani script with recitation and an English translation of the meanings.', fatiha: 'Al-Fatihah', today: "Today's adhkar", from: 'From Hisn al-Muslim, with a counter for each dhikr.', begin: 'Begin', sets: { morning: 'Morning adhkar', evening: 'Evening adhkar', sleep: 'Before sleep', salah: 'After the prayer' } },
  tr: { quran: "Kur'an-ı Kerim", cont: 'Okumaya devam et', surah: (n, a) => `${n}. sure · ${a} ayet`, go: 'Devam et', all: 'Tüm sureler', start: 'Okumaya başla', startD: "Osmanlı hattıyla Kur'an-ı Kerim'in tamamı ve Türkçe meali.", fatiha: 'Fâtiha', today: 'Günün zikirleri', from: 'Hısnul-Müslim’den, her zikir için sayaçla.', begin: 'Başla', sets: { morning: 'Sabah zikirleri', evening: 'Akşam zikirleri', sleep: 'Uykudan önce', salah: 'Namazdan sonra' } },
  id: { quran: "Al-Qur'an Al-Karim", cont: 'Lanjutkan membaca', surah: (n, a) => `Surah ke-${n} · ${a} ayat`, go: 'Lanjutkan', all: 'Semua surah', start: 'Mulai membaca', startD: "Al-Qur'an lengkap dengan rasm Utsmani dan terjemahan maknanya dalam bahasa Indonesia.", fatiha: 'Al-Fatihah', today: 'Zikir hari ini', from: 'Dari Hisnul Muslim, dengan penghitung untuk setiap zikir.', begin: 'Mulai', sets: { morning: 'Zikir pagi', evening: 'Zikir petang', sleep: 'Sebelum tidur', salah: 'Setelah salat' } },
  ur: { quran: 'قرآن مجید', cont: 'پڑھنا جاری رکھیں', surah: (n, a) => `سورت ${n} · ${a} آیات`, go: 'جاری رکھیں', all: 'تمام سورتیں', start: 'پڑھنا شروع کریں', startD: 'عثمانی رسم الخط میں مکمل قرآن، اردو ترجمۂ معانی کے ساتھ۔', fatiha: 'الفاتحہ', today: 'آج کے اذکار', from: 'حصن المسلم سے، ہر ذکر کے لیے کاؤنٹر کے ساتھ۔', begin: 'شروع کریں', sets: { morning: 'صبح کے اذکار', evening: 'شام کے اذکار', sleep: 'سونے سے پہلے', salah: 'نماز کے بعد' } },
};
const KEY = 'noor.lastRead';

/** Records the surah being read (device only) so the home page can offer "continue reading". */
export function LastRead({ surah }: { surah: number }) {
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ s: surah, t: Date.now() })); } catch { /* ignore */ } logDay('q'); }, [surah]);
  return null;
}

export function ContinueReading({ lang = 'ar' }: { lang?: Lang }) {
  const [s, setS] = useState<number | null>(null);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.s >= 1 && v.s <= 114) setS(v.s); } catch { /* ignore */ } }, []);
  const ar = lang === 'ar';
  const base = lp(lang, '/quran'); const w = W[ar ? 'en' : lang as Exclude<Lang, 'ar'>];
  const m = s ? SURAHS[s - 1] : null;
  return (
    <section className="card feature">
      <p className="eyebrow">{ar ? 'القرآن الكريم' : w.quran}</p>
      {m ? (
        <>
          <h2>{ar ? 'تابع القراءة' : w.cont}</h2>
          <p className="feature-title">{ar ? <>سورة {m.name}</> : <>{m.tname}{lang === 'en' && <span className="muted"> · {m.ename}</span>}</>}</p>
          <p className="note">{ar ? `السورة ${arDigits(m.index)} · ${ayat(m.ayas)}` : w.surah(m.index, m.ayas)}</p>
          <div className="row"><Link className="btn" href={`${base}/${m.index}`}><Icon name="quran" />{ar ? 'أكمل' : w.go}</Link><Link className="btn ghost" href={base}>{ar ? 'فهرس السور' : w.all}</Link></div>
        </>
      ) : (
        <>
          <h2>{ar ? 'ابدأ القراءة' : w.start}</h2>
          <p className="note">{ar ? 'المصحف كاملًا بالرسم العثماني، مع التلاوة وتفسير الجلالين وألوان التجويد.' : w.startD}</p>
          <div className="row"><Link className="btn" href={`${base}/1`}><Icon name="quran" />{ar ? 'الفاتحة' : w.fatiha}</Link><Link className="btn ghost" href={base}>{ar ? 'فهرس السور' : w.all}</Link></div>
        </>
      )}
    </section>
  );
}

/** Today's adhkar: picks morning / evening / sleep by the local hour (ids from Hisn al-Muslim). */
const SETS = {
  morning: { id: 27, ar: 'أذكار الصباح', en: 'Morning adhkar' },
  evening: { id: 28, ar: 'أذكار المساء', en: 'Evening adhkar' },
  sleep: { id: 29, ar: 'أذكار النوم', en: 'Before sleep' },
  salah: { id: 25, ar: 'الأذكار بعد السلام من الصلاة', en: 'After the prayer' },
};
export function TodayAdhkar({ lang = 'ar' }: { lang?: Lang }) {
  const [k, setK] = useState<'morning' | 'evening' | 'sleep'>('morning');
  useEffect(() => { const h = new Date().getHours(); setK(h >= 3 && h < 14 ? 'morning' : h >= 14 && h < 21 ? 'evening' : 'sleep'); }, []);
  const ar = lang === 'ar';
  const base = lp(lang, '/adhkar'); const w = W[ar ? 'en' : lang as Exclude<Lang, 'ar'>];
  const main = SETS[k];
  const others = (['morning', 'evening', 'sleep', 'salah'] as const).filter((x) => x !== k);
  return (
    <section className="card feature">
      <p className="eyebrow">{ar ? 'أذكار اليوم' : w.today}</p>
      <h2>{ar ? main.ar : w.sets[k]}</h2>
      <p className="note">{ar ? 'من حصن المسلم، مع عدّاد لكل ذكر.' : w.from}</p>
      <div className="row"><Link className="btn" href={`${base}/${main.id}`}><Icon name="adhkar" />{ar ? 'ابدأ' : w.begin}</Link></div>
      <ul className="chips">{others.map((x) => <li key={x}><Link href={`${base}/${SETS[x].id}`}>{ar ? SETS[x].ar : w.sets[x]}</Link></li>)}</ul>
    </section>
  );
}
