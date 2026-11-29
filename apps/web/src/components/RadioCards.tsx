'use client';
import { RADIOS } from '@/lib/radios';
/** Opens the broadcaster's official live player in a small window, so listening continues while the visitor browses the site. */
export default function RadioCards({ compact = false }: { compact?: boolean }) {
  const open = (url: string) => { const w = window.open(url, 'noor-radio', 'popup,width=460,height=720'); if (!w) location.href = url; };
  return (
    <ul className={`radio-cards${compact ? ' compact' : ''}`}>
      {RADIOS.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => open(r.url)} className="radio-card">
            <span className="radio-live"><i />مباشر</span>
            <strong>{r.ar}</strong>
            {!compact && <span className="radio-about">{r.about}</span>}
            <small>{r.by} · {r.since}</small>
            <span className="radio-go">▶ استمع الآن</span>
          </button>
        </li>))}
    </ul>
  );
}
