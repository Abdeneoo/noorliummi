'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { samePage, type UiLang } from '@/lib/i18n';
/** The site always opens in Arabic. This thin bar keeps that from stranding anyone:
 *  - a visitor whose browser has no Arabic, and who has not chosen a language yet, sees «Also available in: English · …»
 *    (a link, never a redirect; shown until dismissed or a language is chosen);
 *  - a visitor who chose another language and lands on a page that exists only in Arabic is told so, with a way back. */
const NAME: Record<string, string> = { en: 'English', tr: 'Türkçe', id: 'Bahasa Indonesia', ur: 'اردو' };
const ONLY: Record<string, [string, string]> = { en: ['This page is available in Arabic only.', 'Back to the English site'], tr: ['Bu sayfa yalnızca Arapça.', 'Türkçe siteye dön'], id: ['Halaman ini hanya tersedia dalam bahasa Arab.', 'Kembali ke situs Indonesia'], ur: ['یہ صفحہ صرف عربی میں ہے۔', 'اردو سائٹ پر واپس'] };
const cookie = (k: string) => { try { return new RegExp(`(?:^|; )${k}=([a-z]+)`).exec(document.cookie)?.[1] ?? ''; } catch { return ''; } };
const keep = (l: string) => { try { const sec = location.protocol === 'https:' ? ';secure' : ''; document.cookie = `noor_lang=${l};path=/;max-age=31536000;samesite=lax${sec}`; document.cookie = `noor_pick=${l};path=/;max-age=31536000;samesite=lax${sec}`; } catch { /* ignore */ } };
export default function LangHint() {
  const path = usePathname() || '/'; const [mode, setMode] = useState<'' | 'offer' | 'only'>(''); const [pick, setPick] = useState('');
  useEffect(() => {
    const p = cookie('noor_pick'); setPick(p);
    let off = false; try { off = sessionStorage.getItem('noor.langhint.off') === '1' || localStorage.getItem('noor.langhint.off') === '1'; } catch { /* ignore */ }
    if (p && p !== 'ar') { setMode('only'); return; }
    if (p === 'ar' || off) { setMode(''); return; }
    const langs = (navigator.languages?.length ? navigator.languages : [navigator.language || 'ar']).map((x) => x.toLowerCase().split('-')[0]);
    setMode(langs.includes('ar') ? '' : 'offer');
  }, [path]);
  if (!mode) return null;
  if (mode === 'only') { const t = ONLY[pick]; if (!t) return null; const same = samePage(path, pick as UiLang);
    return <div className="lang-hint" lang={pick} dir={pick === 'ur' ? 'rtl' : 'ltr'} role="note"><span>{same ? '' : t[0]}</span><a href={same ?? `/${pick}`}>{same ? NAME[pick] : t[1]}</a></div>; }
  const close = () => { try { localStorage.setItem('noor.langhint.off', '1'); } catch { /* ignore */ } setMode(''); };
  return (
    <div className="lang-hint" lang="en" dir="ltr" role="note">
      <span>Also available in:</span>
      {(['en', 'tr', 'id', 'ur'] as UiLang[]).map((l) => <a key={l} href={samePage(path, l) ?? `/${l}`} lang={l} hrefLang={l} onClick={() => keep(l)}>{NAME[l]}</a>)}
      <button type="button" aria-label="Close" onClick={close}>✕</button>
    </div>);
}
