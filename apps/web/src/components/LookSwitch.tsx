'use client';
import { useEffect, useState } from 'react';

/** Staging only: lets the owner compare proposed looks before anything reaches the live site. Renders nothing elsewhere. */
const KEY = 'noor.look';
const LOOKS: [string, string][] = [['', 'الحالي'], ['a', 'أ'], ['b', 'ب']];

export default function LookSwitch() {
  const [on, setOn] = useState(false);
  const [look, setLook] = useState('');
  useEffect(() => {
    const h = location.hostname;
    if (!(h.startsWith('staging.') || h === 'localhost')) return;
    setOn(true);
    setLook(document.documentElement.getAttribute('data-look') || '');
  }, []);
  if (!on) return null;
  const pick = (k: string) => {
    setLook(k);
    try { localStorage.setItem(KEY, k); } catch { /* ignore */ }
    // The proposed looks are light-theme designs: choosing one switches the page to the light theme so it shows on a dark-mode device.
    if (k) { document.documentElement.setAttribute('data-look', k); document.documentElement.setAttribute('data-theme', 'light'); try { localStorage.setItem('noor.theme', 'light'); } catch { /* ignore */ } }
    else document.documentElement.removeAttribute('data-look');
  };
  return (
    <div className="look-sw" role="group" aria-label="تجربة المظهر">
      <span>المظهر:</span>
      {LOOKS.map(([k, t]) => <button key={k} type="button" aria-pressed={look === k} onClick={() => pick(k)}>{t}</button>)}
    </div>
  );
}
