'use client';
import { useRadioPlay } from './RadioHub';
import { STATIONS } from '@/lib/radio-catalog';
const PICK = ['noor', 'haramain', 'morning-evening', 'hisn'];
/** A few of our stations, one tap to listen (the shared timeline joins wherever the station is now). */
export default function RadioQuick() {
  const p = useRadioPlay();
  const list = PICK.map((s) => STATIONS.find((x) => x.slug === s)).filter((x) => x && (x.status ?? 'active') === 'active');
  return (
    <ul className="rs-list">{list.map((s) => (
      <li key={s!.slug} className={`rs-card${p.current === s!.slug ? ' on' : ''}`}>
        <button type="button" className="rs-play" onClick={() => p.play({ slug: s!.slug, kind: 'virtual', external_url: '', status: 'active' })} aria-label={`استمع إلى ${s!.title_ar}`}>{p.on(s!.slug) ? '❚❚' : '▶'}</button>
        <div className="rs-body"><a className="rs-title" href={`/radio/${s!.slug}`}>{s!.title_ar}</a><small className="rs-state">{s!.about_ar}</small></div>
      </li>))}</ul>
  );
}
