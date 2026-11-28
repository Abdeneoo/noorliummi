import Link from 'next/link';
import { SURAHS } from '@/lib/quran';
import { searchAllLangs, type SLang } from '@/lib/search-intl';

/** Search page for the English, Turkish, Indonesian and Urdu parts of the site. Interface labels await review by native speakers. */
type UI = { h: string; intro: string; ph: string; btn: string; quran: string; adhkar: string; none: string; short: string; first: string; other: string; name: string; dir: 'ltr' | 'rtl' };
export const SEARCH_UI: Record<'en' | 'tr' | 'id' | 'ur', UI> = {
  en: { h: 'Search', intro: 'Word search in the translations of the meanings of the Quran and of Hisn al-Muslim published on the site.', ph: 'Type a word or more', btn: 'Search', quran: 'Quran', adhkar: 'Hisn al-Muslim', none: 'No results', short: 'Type at least three letters.', first: 'Showing the first', other: 'Results in other languages', name: 'English', dir: 'ltr' },
  tr: { h: 'Arama', intro: "Sitedeki Kur'an meali ve Hısnul-Müslim tercümesinde kelime araması.", ph: 'Bir veya daha fazla kelime yazın', btn: 'Ara', quran: "Kur'an-ı Kerim", adhkar: 'Hısnul-Müslim', none: 'Sonuç yok', short: 'En az üç harf yazın.', first: 'İlk sonuçlar gösteriliyor:', other: 'Diğer dillerdeki sonuçlar', name: 'Türkçe', dir: 'ltr' },
  id: { h: 'Pencarian', intro: 'Pencarian kata dalam terjemahan makna Al-Qur\'an dan Hisnul Muslim yang ada di situs ini.', ph: 'Ketik satu kata atau lebih', btn: 'Cari', quran: 'Al-Qur\'an', adhkar: 'Hisnul Muslim', none: 'Tidak ada hasil', short: 'Ketik minimal tiga huruf.', first: 'Menampilkan hasil pertama:', other: 'Hasil dalam bahasa lain', name: 'Indonesia', dir: 'ltr' },
  ur: { h: 'تلاش', intro: 'سائٹ پر موجود قرآن کے معانی کے ترجمے اور حصن المسلم کے ترجمے میں لفظی تلاش۔', ph: 'ایک یا زیادہ الفاظ لکھیں', btn: 'تلاش', quran: 'قرآن مجید', adhkar: 'حصن المسلم', none: 'کوئی نتیجہ نہیں', short: 'کم از کم تین حروف لکھیں۔', first: 'پہلے نتائج دکھائے جا رہے ہیں:', other: 'دوسری زبانوں میں نتائج', name: 'اردو', dir: 'rtl' },
};
const NATIVE: Record<SLang, string> = { en: 'English', tr: 'Türkçe', id: 'Indonesia', ur: 'اردو', fr: 'Français' };
const DIR = (l: SLang) => (l === 'ur' ? 'rtl' : 'ltr');
const ayahHref = (l: SLang, s: number, a: number) => (l === 'fr' ? `/quran/${s}#a${a}` : `/${l}/quran/${s}#a${a}`);
const dhHref = (l: SLang, c: number) => (l === 'en' ? `/en/adhkar/${c}` : `/adhkar/${c}?tr=${l}`);

export async function IntlResults({ q, lang, ui }: { q: string; lang: SLang; ui: UI }) {
  const all = await searchAllLangs(q, lang);
  if (!all.length) return <p className="note" role="status">{ui.none}</p>;
  return <>{all.map(({ lang: l, r }, i) => (
    <section key={l} className="section" lang={l} dir={DIR(l)}>
      {l !== lang && i === all.findIndex((x) => x.lang !== lang) && <p className="eyebrow" lang={lang} dir={ui.dir}>{ui.other}</p>}
      {l !== lang && <h2 style={{ fontSize: '1.05rem' }}>{NATIVE[l]}</h2>}
      {r.ayatTotal > 0 && <><h3>{ui.quran} — {r.ayatTotal}</h3>
        <ol className="tafsir-list" style={{ listStyle: 'none', padding: 0 }}>{r.ayat.map((x) => <li key={`${x.s}:${x.a}`} className="card">
          <p style={{ margin: 0, lineHeight: 1.8 }}>{x.t.length > 320 ? `${x.t.slice(0, 320)}…` : x.t}</p>
          <p className="meta"><Link href={ayahHref(l, x.s, x.a)}>{SURAHS[x.s - 1].tname} <span lang="ar" dir="rtl">({SURAHS[x.s - 1].name})</span> {x.s}:{x.a}</Link></p></li>)}</ol>
        {r.ayatTotal > r.ayat.length && <p className="note">{ui.first} {r.ayat.length}</p>}</>}
      {r.adhkarTotal > 0 && <><h3>{ui.adhkar} — {r.adhkarTotal}</h3>
        <ul className="tafsir-list" style={{ listStyle: 'none', padding: 0 }}>{r.adhkar.map((x, k) => <li key={k} className="card">
          {x.ar && <p lang="ar" dir="rtl" style={{ margin: '0 0 6px', lineHeight: 2 }}>{x.ar.length > 200 ? `${x.ar.slice(0, 200)}…` : x.ar}</p>}
          <p style={{ margin: 0, lineHeight: 1.8 }}>{x.t.length > 300 ? `${x.t.slice(0, 300)}…` : x.t}</p>
          <p className="meta"><Link href={dhHref(l, x.c)}>{x.title || `#${x.c}`}</Link></p></li>)}</ul></>}
    </section>))}</>;
}

export default async function IntlSearch({ lang, q }: { lang: 'en' | 'tr' | 'id' | 'ur'; q: string }) {
  const ui = SEARCH_UI[lang]; const short = q && q.replace(/\s/g, '').length < 3;
  return (
    <article style={{ maxWidth: 860, margin: '0 auto' }} lang={lang} dir={ui.dir}>
      <header className="page-head"><h1>{ui.h}</h1><p>{ui.intro}</p></header>
      <form className="row" role="search" action={`/${lang}/search`}><input type="search" name="q" defaultValue={q} placeholder={ui.ph} aria-label={ui.ph} autoFocus={!q} style={{ flex: 1, minHeight: 44 }} /><button className="btn">{ui.btn}</button></form>
      {short && <p className="note" role="alert">{ui.short}</p>}
      {q && !short && <IntlResults q={q} lang={lang} ui={ui} />}
    </article>
  );
}
