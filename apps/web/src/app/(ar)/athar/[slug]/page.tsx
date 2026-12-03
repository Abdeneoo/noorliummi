import type { Metadata } from 'next';
import type React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AtharTools from '@/components/AtharTools';
import KhatmaPlayer from '@/components/KhatmaPlayer';
import Tasbeeh from '@/components/Tasbeeh';
import Lantern from '@/components/Lantern';
import PlayTrack from '@/components/PlayTrack';
import { IHA } from '@/lib/duas';
import { readyPlaylists } from '@/lib/playlists-ready';
import { RECITERS, ayahUrl, surahUrl } from '@/lib/reciters';
import { SURAHS } from '@/lib/quran';
const START = SURAHS.reduce<number[]>((a, s, i) => { a.push(i === 0 ? 1 : a[i - 1] + SURAHS[i - 1].ayas); return a; }, []);
import { feminine, FEMININE_BASIS } from '@/lib/dua';
import { ADHKAR, loadAdhkar } from '@/lib/adhkar';
import AtharShare from '@/components/AtharShare';
import { forName, isSlug } from '@/lib/athar';
import { parseLayout } from '@/lib/athar-name';
import { resolvePicks } from '@/lib/athar-picks';
import { featuredPages, getPage } from '@/lib/athar-store';
import { ogVersion } from '@/lib/og-meta';
import surahs from '@/generated/surahs.json';
import adhkar from '@/generated/adhkar/index.json';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const robots = { index: false, follow: false, nocache: true };
  try {
    const p = isSlug(slug) ? await getPage(slug) : null;
    if (p && p.status === 'active') {
      const title = `${p.display_name} — صفحة أثر`; const d = (p.dedication || 'صدقة جارية: سور وأذكار ودعاء. ادخل واقرأ وادعُ.').slice(0, 160);
      const img = { url: `/api/og/athar/${slug}?v=${ogVersion(p.display_name, p.dedication)}`, width: 1200, height: 630, alt: `صدقة جارية — ${p.display_name} — نور لأمي`, type: 'image/png' };
      return { title, description: d, robots, alternates: { canonical: `/athar/${slug}` }, openGraph: { type: 'article', title: `${title} — نور لأمي`, description: d, url: `/athar/${slug}`, siteName: 'نور لأمي', locale: 'ar_AR', images: [img] }, twitter: { card: 'summary_large_image', title: `${title} — نور لأمي`, description: d, images: [img.url] } };
    }
  } catch { /* db unavailable */ }
  return { title: 'صفحة أثر', robots };
}
const S = surahs as { index: number; name: string; ayas: number }[];
const A = adhkar as { id: number; title: string }[];

export default async function AtharPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const p = await getPage(slug);
  if (!p) notFound();
  if (p.status === 'frozen') {
    return <article className="card" style={{ maxWidth: 720, margin: '24px auto' }}><h1>الصفحة موقوفة مؤقتًا</h1><p>وصلت عن هذه الصفحة بلاغات، فأُوقفت حتى تُراجَع.</p></article>;
  }
  // The page's recorded duas (chosen by its owner from licensed sources), played in the site-wide player so they continue while browsing.
  const set = p.audio_set || 'od-dead';
  type T = { id: string; src: string; title: string; by?: string; license?: string; source?: string; text?: string; page: string };
  let duaTracks: T[] = []; let duaNote = '';
  if (set === 'od-dead') {
    duaTracks = (await Promise.all([56, 57, 59, 60, 61].map(async (id) => ({ id, c: await loadAdhkar(id) }))))
      .flatMap(({ id, c }) => c.items.filter((x) => x.a).map((x) => ({ id: `athar-${slug}-${id}-${x.n}`, src: `/audio/adhkar/${x.a}`, title: `${ADHKAR.find((a) => a.id === id)?.title ?? ''} — ${forName(p.display_name)}`, by: 'محمد جمعة (OpenDua)', license: 'CC BY 4.0', source: `حصن المسلم: ${x.r}`, text: x.t, page: `/athar/${slug}` })));
    duaNote = 'أدعية من «حصن المسلم» بصوت محمد جمعة (OpenDua، CC BY 4.0)';
  } else if (set.startsWith('ih-')) {
    const it = IHA.find((x) => `ih-${x.id}` === set);
    if (it) { const f = it.attachments.filter((a) => a.type === 'MP3'); const all = f.length > 1 ? f.filter((a) => !/كامل/.test(a.desc ?? '')) : f; const dead = all.filter((a) => /الميت|للميت|المحتضر|مصيبة|التعزية|القبر|القبور|الفرط|للفرط|المريض|للمريض/.test(a.desc ?? '')); const parts = dead.length ? dead : all; const reader = it.by.filter((x) => x.kind === 'author').map((x) => x.title).join('، ');
      duaTracks = parts.map((a, k) => ({ id: `ih${it.id}-${k}`, src: a.url, title: a.desc || it.title, by: reader, source: `IslamHouse: ${it.title}`, page: `/athar/${slug}` })); duaNote = `${it.title} — ${reader} (IslamHouse)`; }
  }
  if (set.startsWith('pl-')) {
    const l = (await readyPlaylists()).find((x) => `pl-${x.id}` === set);
    if (l) {
      const husary = RECITERS.findIndex((r) => r.id === 'ar.husary');
      const ay = l.ayat.map((x) => ({ id: `q${x.s}:${x.a}:ar.husary`, src: ayahUrl(RECITERS[husary], START[x.s - 1] + x.a - 1), title: x.title, by: RECITERS[husary].name, source: 'تلاوة الآية كاملة — Islamic Network', text: x.t, page: `/athar/${slug}` }));
      duaTracks = [...l.tracks.map((t) => ({ ...t, page: `/athar/${slug}` })), ...ay]; duaNote = `قائمة «${l.title}» من مكتبة الموقع`;
    }
  }
  // Surahs chosen by the owner play here in the page, in the voice the owner chose for the khatma (or the first full-surah reciter).
  const chosen = p.items.find((it) => it.kind === 'reciter'); const full = RECITERS.filter((r) => r.mode === 'surah');
  const voice = (chosen && RECITERS[chosen.ref]?.mode === 'surah' ? RECITERS[chosen.ref] : full[0]) ?? null;
  const surahTracks = voice ? p.items.filter((it) => it.kind === 'surah').map((it) => ({ id: `athar-s-${slug}-${it.ref}`, src: surahUrl(voice, it.ref), title: `سورة ${S[it.ref - 1].name}`, by: voice.name, page: `/athar/${slug}` })) : [];
  let others: Awaited<ReturnType<typeof featuredPages>> = []; try { others = await featuredPages(slug); } catch { /* optional */ }
  const picked = await resolvePicks(p.items);
  const dead = (await loadAdhkar(56)).items[0];
  const duaText = p.gender === 'f' ? feminine(dead.t) : dead.t;
  const SEC: Record<string, React.ReactNode> = {
    lantern: <>
      <Lantern slug={slug} name={p.display_name} />
    </>,
    audio: <>
      {set === 'quran-duas' && <section className="card"><h2 style={{ marginTop: 0 }}>أدعية القرآن الكريم</h2><p className="note">اختر القارئ واستمع إلى أدعية القرآن، تُتلى كل آية كاملة.</p><Link className="btn" href="/duas/quran">افتح أدعية القرآن</Link></section>}
      {duaTracks.length > 0 && <section className="card"><h2 style={{ marginTop: 0 }}>استمع إلى الدعاء</h2>
        <p className="note">{duaTracks.length.toLocaleString('ar-EG')} تسجيلًا، يستمر تشغيلها وأنت تتصفح الموقع. <Link href="/sources">المصادر</Link></p>
        <PlayTrack tracks={duaTracks} label="▶ شغّل الأدعية" className="btn" /></section>}
    </>,
    khatma: <>
      {p.items.filter((it) => it.kind === 'reciter').map((it) => <KhatmaPlayer key="k" reciter={it.ref} pageKey={slug.slice(0, 12)} atharSlug={slug} />)}
    </>,
    read: <>
      {p.items.some((it) => it.kind === 'surah' || it.kind === 'dhikr') && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>اقرأ واستمع</h2>
          {surahTracks.length > 1 && <PlayTrack tracks={surahTracks} label={`▶ استمع إلى السور كلها — ${voice?.name ?? ''}`} className="btn" />}
          <ul className="athar-items athar-read">
            {p.items.filter((it) => it.kind === 'surah' || it.kind === 'dhikr').map((it) => it.kind === 'surah'
              ? <li key={`s${it.ref}`}><Link href={`/quran/${it.ref}`}>سورة {S[it.ref - 1].name}</Link>{surahTracks.find((t) => t.id.endsWith(`-${it.ref}`)) && <PlayTrack tracks={[surahTracks.find((t) => t.id.endsWith(`-${it.ref}`))!]} label="▶ استمع" />}</li>
              : <li key={`d${it.ref}`}><Link href={`/adhkar/${it.ref}`}>{A.find((a) => a.id === it.ref)?.title}</Link></li>)}
          </ul>
        </section>
      )}
    </>,
    picks: <>
      {picked.length > 0 && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>أدعية وأحاديث مختارة</h2>
          <ul className="athar-picked">{picked.map((x) => <li key={`${x.kind}${x.ref}`}><p lang="ar">{x.text}</p><small>{x.source}</small></li>)}</ul>
        </section>
      )}
    </>,
    owner: <>
      {p.dua_text && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>دعاء صاحب الصفحة</h2>
          <p style={{ whiteSpace: 'pre-line', lineHeight: 2.1 }}>{p.dua_text}</p>
        </section>
      )}
    </>,
    tasbeeh: <>
      <Tasbeeh storeKey={`athar-${slug.slice(0, 12)}`} atharSlug={slug} />
    </>,
  };
  return (
    <article style={{ maxWidth: 720, margin: '24px auto', display: 'grid', gap: 20 }}>
      <section className={`card dedication${p.featured ? ' athar-featured' : ''}`} style={{ textAlign: 'center' }}>
        <p className="meta"><span>{p.featured ? '★ صفحة أثر مميّزة' : 'صفحة أثر'}</span></p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.photo_status === 'approved' && <img className="athar-photo" src={`/api/athar/${slug}/photo?v=${p.photo_v}`} alt={p.display_name} width={132} height={132} loading="eager" />}
        <h1 style={{ margin: '8px 0' }}>{p.display_name}</h1>
        {(p.relation || p.died_on) && <p className="note" style={{ margin: 0 }}>{[p.relation, p.died_on && `توفي${p.gender === 'f' ? 'ت' : ''} ${new Date(p.died_on).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}`].filter(Boolean).join(' · ')}</p>}
        {p.dedication && <p style={{ whiteSpace: 'pre-line' }}>{p.dedication}</p>}
        <p lang="ar" style={{ fontFamily: 'var(--font-quran)', lineHeight: 2.2, marginBottom: 0 }}>{duaText}</p>
        <p className="note" style={{ margin: 0 }}>رواه مسلم ({dead.r}) — حصن المسلم{p.gender === 'f' ? <>، <a href={FEMININE_BASIS.url} rel="noopener">{FEMININE_BASIS.label}</a></> : p.gender === 'pl' ? '، بلفظ الحديث كما ورد' : ''}.</p>
      </section>
      {parseLayout(p.layout).filter((x) => !x.hidden).map((x) => <div key={x.key} className="athar-sec">{SEC[x.key]}</div>)}
      <AtharShare slug={slug} name={p.display_name} dua={p.dua_text} />
      {others.length > 0 && <section className="card"><h2 style={{ marginTop: 0 }}>ادعُ لهم أيضًا</h2>
        <ul className="athar-dir">{others.map((o) => <li key={o.slug} className="featured"><Link href={`/athar/${o.slug}`}><span className="athar-star">★ صفحة مميّزة</span><strong>{o.display_name}</strong>{o.relation && <small>{o.relation}</small>}</Link></li>)}</ul></section>}
      <section className="card athar-cta">
        <h2 style={{ marginTop: 0 }}>اصنع صفحة لمن فقدت</h2>
        <p>تستطيع أن تصنع صفحة مثل هذه لوالدك أو والدتك أو أي متوفى عزيز عليك، مجانًا وبلا تسجيل:</p>
        <ol className="athar-steps">
          <li><b>اكتب الاسم</b><span>اسم من تهدي له الصفحة.</span></li>
          <li><b>اختر ما يُقرأ ويُسمع</b><span>سور، أو ختمة كاملة بصوت قارئ تختاره، وأذكار وأدعية.</span></li>
          <li><b>شارك الرابط</b><span>ليقرأ ويدعو كل من يفتحه.</span></li>
        </ol>
        <Link className="btn" href="/athar#new">ابدأ الآن — دقيقة واحدة</Link>
      </section>
      <p className="note">كتب نصوص هذه الصفحة منشئُها، وليست من موقع نور لأمي.</p>
      <AtharTools slug={slug} initial={{ display_name: p.display_name, dedication: p.dedication, dua_text: p.dua_text, items: p.items, listed: p.listed, gender: p.gender, relation: p.relation, died_on: p.died_on ?? '', audio_set: p.audio_set, layout: p.layout }} photo={p.photo_status} />
    </article>
  );
}
