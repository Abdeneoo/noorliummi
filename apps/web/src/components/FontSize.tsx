'use client';
import { useEffect, useState } from 'react';
import type { UiLang } from '@/lib/i18n';
const STEPS = [0.9, 1, 1.1, 1.2, 1.3];
/** A−/A+: scales the whole site's text (rem-based), remembered on this device. Helps older readers. */
const FS: Record<UiLang, [string, string, string, string, string]> = {
  ar: ['حجم الخط', 'تصغير الخط', 'وضع التباين العالي لضعف البصر', 'تباين عالٍ', 'تكبير الخط'],
  en: ['Text size', 'Smaller text', 'High contrast mode', 'High contrast', 'Larger text'],
  tr: ['Yazı boyutu', 'Yazıyı küçült', 'Yüksek kontrast modu', 'Yüksek kontrast', 'Yazıyı büyüt'],
  id: ['Ukuran teks', 'Perkecil teks', 'Mode kontras tinggi', 'Kontras tinggi', 'Perbesar teks'],
  ur: ['متن کا سائز', 'متن چھوٹا کریں', 'زیادہ کنٹراسٹ موڈ', 'زیادہ کنٹراسٹ', 'متن بڑا کریں'],
};
export default function FontSize({ lang = 'ar' }: { lang?: UiLang }) {
  const [v, setV] = useState(1); const [hc, setHc] = useState(false);
  useEffect(() => { setHc(document.documentElement.getAttribute('data-contrast') === 'high'); }, []);
  const toggleHc = () => { const on = !hc; setHc(on); if (on) document.documentElement.setAttribute('data-contrast', 'high'); else document.documentElement.removeAttribute('data-contrast'); try { localStorage.setItem('noor.hc', on ? '1' : '0'); } catch { /* ignore */ } };
  useEffect(() => { try { const f = Number(localStorage.getItem('noor.fs')); if (STEPS.includes(f)) setV(f); } catch { /* ignore */ } }, []);
  const set = (d: number) => {
    const i = Math.min(STEPS.length - 1, Math.max(0, STEPS.indexOf(v) + d)); const f = STEPS[i]; setV(f);
    document.documentElement.style.fontSize = `${f * 100}%`;
    try { localStorage.setItem('noor.fs', String(f)); } catch { /* ignore */ }
  };
  const ar = lang === 'ar'; const f = FS[lang];
  return (
    <div className="font-size" role="group" aria-label={f[0]}>
      <button type="button" onClick={() => set(-1)} disabled={v === STEPS[0]} aria-label={f[1]}><span aria-hidden="true">{ar ? 'ا' : 'A'}<small>−</small></span></button>
      <button type="button" onClick={toggleHc} aria-pressed={hc} aria-label={f[2]} title={f[3]}><span aria-hidden="true">◐</span></button>
      <button type="button" onClick={() => set(1)} disabled={v === STEPS[STEPS.length - 1]} aria-label={f[4]}><span aria-hidden="true">{ar ? 'ا' : 'A'}<small>+</small></span></button>
    </div>
  );
}
