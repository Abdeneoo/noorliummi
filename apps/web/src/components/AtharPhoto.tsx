'use client';
import { useState } from 'react';
import { readMine } from './AtharForm';

/** Owner only: add or remove the page's photo. The browser shrinks it to a small JPEG before sending; visitors see it after the site's review. */
async function shrink(file: File, max = 720): Promise<Blob | null> {
  try {
    const img = await createImageBitmap(file); const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.86));
  } catch { return null; }
}
export default function AtharPhoto({ slug, status }: { slug: string; status: string }) {
  const [st, setSt] = useState(status); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const head = () => ({ 'x-edit-token': readMine()[slug] ?? '' });
  const pick = async (f: File | undefined) => {
    if (!f) return; setBusy(true); setMsg('');
    const blob = await shrink(f);
    if (!blob) { setMsg('تعذّرت قراءة الصورة. جرّب صورة أخرى.'); setBusy(false); return; }
    const r = await fetch(`/api/athar/${slug}/photo`, { method: 'POST', headers: { 'content-type': 'image/jpeg', ...head() }, body: blob }).catch(() => null);
    const j = await r?.json().catch(() => ({})); setBusy(false);
    if (r?.ok) { setSt('pending'); setMsg('وصلت الصورة. تظهر للزوار بعد مراجعتها.'); } else setMsg(j?.error ?? 'تعذّر رفع الصورة.');
  };
  const remove = async () => { setBusy(true); const r = await fetch(`/api/athar/${slug}/photo`, { method: 'DELETE', headers: head() }).catch(() => null); setBusy(false); if (r?.ok) { setSt('none'); setMsg('حُذفت الصورة.'); } };
  return (
    <div className="card athar-photo-tool">
      <b>صورة صاحب الصفحة <small>(اختياري)</small></b>
      <p className="note" style={{ margin: 0 }}>{st === 'approved' ? 'الصورة ظاهرة للزوار.' : st === 'pending' ? 'الصورة بانتظار المراجعة، وتظهر للزوار بعد اعتمادها.' : 'أضف صورة تظهر أعلى الصفحة. تُراجَع قبل ظهورها للزوار.'}</p>
      <div className="row" style={{ margin: 0 }}>
        <label className="btn ghost">{st === 'none' ? 'اختر صورة' : 'غيّر الصورة'}<input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
        {st !== 'none' && <button type="button" className="btn ghost" disabled={busy} onClick={remove}>احذف الصورة</button>}
      </div>
      {msg && <p className="note" role="status" style={{ margin: 0 }}>{msg}</p>}
    </div>
  );
}
