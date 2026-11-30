'use client';
import { useEffect } from 'react';
/** Set by /tv on this device: site pages opened from the TV screen then drop their header, footer and tab bar. */
export const TV_FLAG = 'noor.tv';
/** A TV remote sends arrow keys, Enter and Back. Arrows move focus to the nearest focusable element in that direction
 *  (inside `scopeSel` when such a panel is open); Back/Escape calls `onBack`, which returns true when it handled it. */
export function useRemote(onBack: () => boolean, sel = '[data-f]', scopeSel = '') {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
      if (e.key === 'Escape' || e.key === 'BrowserBack' || e.key === 'GoBack' || (e.key === 'Backspace' && !typing)) { if (onBack()) e.preventDefault(); return; }
      if (!dir || typing) return;
      const scope: ParentNode = (scopeSel && document.querySelector(scopeSel)) || document;
      const all = [...scope.querySelectorAll<HTMLElement>(sel)].filter((x) => x.offsetParent !== null && !x.hasAttribute('disabled'));
      const cur = document.activeElement instanceof HTMLElement && all.includes(document.activeElement) ? document.activeElement : null;
      if (!cur) { if (all[0]) { e.preventDefault(); all[0].focus(); } return; }
      const a = cur.getBoundingClientRect(); const ax = a.left + a.width / 2; const ay = a.top + a.height / 2;
      let best: HTMLElement | null = null; let bestScore = Infinity;
      for (const el of all) {
        if (el === cur) continue; const b = el.getBoundingClientRect(); const dx = b.left + b.width / 2 - ax; const dy = b.top + b.height / 2 - ay;
        const along = dx * dir[0] + dy * dir[1]; if (along <= 4) continue; const across = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
        const score = along + across * 2.5; if (score < bestScore) { bestScore = score; best = el; }
      }
      if (best) { e.preventDefault(); best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [onBack, sel, scopeSel]);
}
