'use client';
import { useEffect, useState } from 'react';
type Mode = 'auto' | 'light' | 'dark';
const LABELS = { ar: { auto: 'تلقائي', light: 'فاتح', dark: 'داكن' }, en: { auto: 'Auto', light: 'Light', dark: 'Dark' }, tr: { auto: 'Oto', light: 'Açık', dark: 'Koyu' }, id: { auto: 'Oto', light: 'Terang', dark: 'Gelap' }, ur: { auto: 'خودکار', light: 'روشن', dark: 'تاریک' } } as const;
const ARIA = { ar: (m: string) => `المظهر: ${m}. اضغط للتغيير`, en: (m: string) => `Theme: ${m}. Tap to change`, tr: (m: string) => `Tema: ${m}. Değiştirmek için dokunun`, id: (m: string) => `Tema: ${m}. Ketuk untuk mengganti`, ur: (m: string) => `تھیم: ${m}۔ بدلنے کے لیے دبائیں` };
export default function ThemeToggle({ lang = 'ar' }: { lang?: 'ar' | 'en' | 'tr' | 'id' | 'ur' }) {
  const LABEL: Record<Mode, string> = LABELS[lang];
  const [mode, setMode] = useState<Mode>('light');
  useEffect(() => {
    try { setMode((localStorage.getItem('noor.theme') as Mode) || 'light'); } catch { /* ignore */ }
    // Keep other open tabs in step when the theme changes in one of them.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'noor.theme') return;
      const m = (e.newValue as Mode) || 'light'; setMode(m);
      if (m === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', m);
    };
    window.addEventListener('storage', onStorage); return () => window.removeEventListener('storage', onStorage);
  }, []);
  const next = () => {
    // Light is the default; the order is light, dark, then follow the device.
    const m: Mode = mode === 'light' ? 'dark' : mode === 'dark' ? 'auto' : 'light';
    setMode(m);
    if (m === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', m);
    try { localStorage.setItem('noor.theme', m); } catch { /* ignore */ }
  };
  return <button type="button" className="theme-toggle" onClick={next} aria-label={ARIA[lang](LABEL[mode])}>{LABEL[mode]}</button>;
}
