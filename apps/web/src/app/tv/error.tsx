'use client';
import { useEffect, useRef } from 'react';

/** If anything on the TV screen fails, a clear message and one button the remote can press, never a blank white page. */
export default function TvError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { btn.current?.focus(); }, []);
  return (
    <div className="tv" style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', textAlign: 'center' }}>
      <div>
        <h1 className="tv-name">نور لأمي</h1>
        <p style={{ fontSize: '1.6em', margin: '1em 0' }}>حدث خطأ في عرض الشاشة.</p>
        {/* The error's own words, small, so a photo of the screen says what went wrong on that TV. */}
        <p dir="ltr" style={{ fontSize: '.8em', opacity: .6, margin: '0 0 1.5em' }}>{String(error?.message ?? '').slice(0, 200)}</p>
        <button ref={btn} type="button" data-f className="tv-btn" onClick={() => { reset(); location.reload(); }}>إعادة المحاولة</button>
      </div>
    </div>
  );
}
