import type { MetadataRoute } from 'next';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import surahs from '@/generated/surahs.json';
import { ADHKAR } from '@/lib/adhkar';
import { asbabFor } from '@/lib/asbab';
import { bookList } from '@/lib/books';
import { LIBRARY } from '@/lib/library';
import { ROUTES } from '@/lib/routes.gen';
export const dynamic = 'force-dynamic';
/** Pages that are private, per-visitor or deliberately kept out of search engines. */
const SKIP = /^\/(account|admin|review|circle|recordings|report|display|offline|khatma|athar|gift|family|contribute|start|embed)(\/|$)|^\/duas\/more$|^\/(en\/)?(athar|playlists|account)(\/|$)/;
/** Empty on staging; the full list only when NOOR_PUBLIC=1 (after launch approval). Built from the real route list
 *  (src/lib/routes.gen.ts), so a new section is included without editing this file. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (process.env.NOOR_PUBLIC !== '1') return [];
  const base = (process.env.SITE_URL || 'https://staging.noorliummi.io').replace(/\/$/, '');
  const S = (surahs as { index: number }[]).map((s) => s.index);
  const fixed = (['ar', 'en', 'tr', 'id', 'ur'] as const).flatMap((l) => ROUTES[l].filter((r) => !r.includes('*')).map((r) => (l === 'ar' ? r || '/' : `/${l}${r}`)));
  const gharib = S.filter((n) => existsSync(join(process.cwd(), 'src/generated/gharib', `${n}.json`)));
  const paths = [...fixed,
    ...S.flatMap((n) => [`/quran/${n}`, `/quran/${n}/words`, `/tafsir/${n}`, `/en/quran/${n}`, `/tr/quran/${n}`, `/id/quran/${n}`, `/ur/quran/${n}`]),
    ...ADHKAR.flatMap((c) => [`/adhkar/${c.id}`, `/tr/adhkar/${c.id}`, `/id/adhkar/${c.id}`, `/ur/adhkar/${c.id}`]),
    ...S.filter((n) => asbabFor(n).length).map((n) => `/asbab/${n}`),
    ...gharib.map((n) => `/gharib/${n}`),
    ...bookList().flatMap((b) => [...(b.chapters > 1 ? [`/books/${b.slug}`] : []), ...Array.from({ length: b.chapters }, (_, i) => `/books/${b.slug}/${i + 1}`)]),
    ...LIBRARY.flatMap((b) => [`/library/${b.key}`, ...b.sections.map((s) => `/library/${b.key}/${s.i}`)])];
  return [...new Set(paths)].filter((p) => !SKIP.test(p)).map((p) => ({ url: `${base}${p}` }));
}
