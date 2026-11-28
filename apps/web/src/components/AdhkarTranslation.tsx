'use client';
import { useEffect, useState } from 'react';
type Tr = { book: number; title: string; items: { ar: string; t: string }[] };
const LANGS = { en: { name: 'English', dir: 'ltr' }, fr: { name: 'Français', dir: 'ltr' }, ur: { name: 'اردو', dir: 'rtl' }, tr: { name: 'Türkçe', dir: 'ltr' }, id: { name: 'Indonesia', dir: 'ltr' } } as const;
type L = keyof typeof LANGS;
const KEY = 'noor.adhkar.tr';
const BOOK: Record<number, string> = { 12290: 'الأذكار التي تقال صباحًا ومساءً', 12306: 'حصن المسلم (الإصدار 4.0)', 819: 'حصن المسلم — الطبعة الإنجليزية', 861: 'Hısnul-Müslim — ترجمة إسماعيل ياشا، مراجعة محمد مسلم شاهين', 1089: 'Kumpulan Doa Dalam Alquran & Hadits — ترجمة محروس علي' };
/** The publisher's own translation of this chapter, phrase by phrase with its Arabic, exactly as published by IslamHouse. */
export default function AdhkarTranslation({ data, initial, labels }: { data: Partial<Record<L, Tr>>; initial?: L; labels?: [string, string, string, string] }) {
  const lb = labels ?? ['ترجمة هذا الباب:', 'بدون', 'دار الإسلام', 'قد يختلف لفظ النص العربي يسيرًا عن نسختنا بحسب الطبعة.']; const langs = (Object.keys(LANGS) as L[]).filter((l) => data[l]); const [lang, setLang] = useState<L | ''>(initial && data[initial] ? initial : '');
  useEffect(() => { if (initial) return; try { const q = new URLSearchParams(location.search).get('tr'); const ck = /(?:^|; )noor_lang=([a-z]+)/.exec(document.cookie)?.[1]; const v = (q || localStorage.getItem(KEY) || ck) as L | null; if (v && data[v]) setLang(v); } catch { /* ignore */ } }, [data, initial]);
  const pick = (l: L | '') => { setLang(l); try { if (l) localStorage.setItem(KEY, l); else localStorage.removeItem(KEY); } catch { /* ignore */ } };
  if (!langs.length) return null; const d = lang ? data[lang] : null;
  return (
    <section className="section" aria-label="ترجمة الباب">
      <div className="row" style={{ alignItems: 'center' }}><strong>{lb[0]}</strong>
        <button type="button" className={!lang ? 'btn small' : 'btn ghost small'} aria-pressed={!lang ? 'true' : 'false'} onClick={() => pick('')}>{lb[1]}</button>
        {langs.map((l) => <button key={l} type="button" lang={l} className={lang === l ? 'btn small' : 'btn ghost small'} aria-pressed={lang === l ? 'true' : 'false'} onClick={() => pick(l)}>{LANGS[l].name}</button>)}</div>
      {d && lang && <div className="card">
        <h2 lang={lang} dir={LANGS[lang].dir} style={{ fontSize: '1.1rem' }}>{d.title}</h2>
        <ol className="adhkar-tr">{d.items.map((x, i) => <li key={i}>{x.ar && <p className="ar" lang="ar" dir="rtl" style={{ whiteSpace: 'pre-line' }}>{x.ar}</p>}<p className="he-tr" lang={lang} dir={LANGS[lang].dir} style={{ whiteSpace: 'pre-line' }}>{x.t}</p></li>)}</ol>
        <p className="note">{BOOK[d.book] ? `${BOOK[d.book]} — ${lb[2]}. ` : ''}{lb[3]}</p>
      </div>}
    </section>
  );
}
