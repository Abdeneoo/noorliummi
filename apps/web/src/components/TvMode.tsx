'use client';
import { useCallback, useEffect, useState } from 'react';
import { TV_FLAG, useRemote } from '@/lib/tv-remote';
/** On a device that opened the TV screen: site pages are driven by the remote too (arrows move between links and
 *  buttons, Back returns), and a «شاشة التليفزيون» button is always one press away. Does nothing on other devices. */
export default function TvMode() {
  const [on, setOn] = useState(false);
  useEffect(() => { try { setOn(sessionStorage.getItem(TV_FLAG) === '1' && !location.pathname.startsWith('/admin')); } catch { /* ignore */ } }, []);
  const back = useCallback(() => { if (!on) return false; if (history.length > 1) history.back(); else location.href = '/tv'; return true; }, [on]);
  useRemote(back, on ? 'main a[href], main button, main summary, main select, .tv-back' : '.tv-none');
  useEffect(() => { if (on) setTimeout(() => (document.querySelector<HTMLElement>('main button, main a.btn, .tv-back'))?.focus(), 400); }, [on]);
  if (!on) return null;
  return <a className="tv-back" href="/tv">⟵ شاشة التليفزيون</a>;
}
