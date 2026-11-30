'use client';
import { useEffect, useState } from 'react';
/** One loading state for every page that waits for data: soft placeholder bars at first; if nothing has arrived after a few
 *  seconds, a plain message and a «try again» button instead of a spinner that never ends. */
export default function Loading({ lang = 'ar', lines = 3, after = 8000 }: { lang?: 'ar' | 'en'; lines?: number; after?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), after); return () => clearTimeout(t); }, [after]);
  const ar = lang === 'ar';
  if (slow) return (
    <div className="card load-fail" role="alert">
      <p>{ar ? 'التحميل يأخذ وقتًا أطول من المعتاد. تحقّق من اتصالك ثم أعد المحاولة.' : 'This is taking longer than usual. Check your connection and try again.'}</p>
      <button type="button" className="btn" onClick={() => location.reload()}>{ar ? 'أعد المحاولة' : 'Try again'}</button>
    </div>);
  return (
    <div className="skeleton" aria-busy="true" role="status">
      <span className="sr-only">{ar ? 'جارٍ التحميل…' : 'Loading…'}</span>
      {Array.from({ length: lines }, (_, i) => <span key={i} className="sk-line" style={{ width: `${[92, 78, 60, 85, 70][i % 5]}%` }} />)}
    </div>);
}
