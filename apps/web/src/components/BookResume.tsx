'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
const key = (slug: string) => `noor.book.${slug}`;
/** Remembers the chapter being read (on this device only). Put on a chapter page it saves; on the book page it offers to continue. */
export default function BookResume({ slug, n, base = '/books', label = 'أكمل من حيث توقفت: الفصل' }: { slug: string; n?: number; base?: string; label?: string }) {
  const [at, setAt] = useState(0);
  useEffect(() => { try { if (n) localStorage.setItem(key(slug), String(n)); else setAt(Number(localStorage.getItem(key(slug))) || 0); } catch { /* ignore */ } }, [slug, n]);
  if (n || at < 2) return null;
  return <p><Link className="btn" href={`${base}/${slug}/${at}`}>{label} {at.toLocaleString('ar-EG')}</Link></p>;
}
