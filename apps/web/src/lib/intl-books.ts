import 'server-only';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { XLang } from './i18n';
/** IslamHouse books in Turkish, Indonesian and Urdu, extracted verbatim from the publisher's Word files (scripts/build-intl-books.py). */
export type IBook = { lang: XLang; slug: string; kind: 'umrah' | 'fiqh'; ih: number; title: string; author: string; by: string; publisher: string; source: string; sections: { h: string; p: string[] }[] };
const dir = (l: XLang) => join(process.cwd(), 'src/data/intl-books', l);
const cache = new Map<string, IBook>();
export function book(l: XLang, slug: string): IBook | null {
  const k = `${l}/${slug}`; if (cache.has(k)) return cache.get(k)!;
  const f = join(dir(l), `${slug}.json`); if (!/^[a-z0-9-]+$/.test(slug) || !existsSync(f)) return null;
  const b = JSON.parse(readFileSync(f, 'utf8')) as IBook;
  // Heading-only sections (title-page lines, group headings) are left out: every section kept has text, and its own heading.
  const out = b.sections.filter((s) => s.p.length).map((s) => ({ h: s.h || b.title, p: s.p }));
  b.sections = out; cache.set(k, b); return b;
}
export function books(l: XLang, kind?: IBook['kind']): IBook[] {
  if (!existsSync(dir(l))) return [];
  return readdirSync(dir(l)).filter((f) => f.endsWith('.json')).map((f) => book(l, f.slice(0, -5))!).filter((b) => b && (!kind || b.kind === kind));
}
