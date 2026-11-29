import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
/** IslamHouse Quran albums (136 listed, 129 available; complete or near-complete recitations), streamed from d1.islamhouse.com. */
export interface Album { id: number; title: string; description: string; url: string; by: { id: number; title: string; kind: string }[]; files: { n: number; size: string; url: string; d: string }[] }
let A: Album[] | null = null;
/** Albums whose files no longer exist on IslamHouse (every file redirects to its 404 page; checked 2026-11-29). Hidden until the source returns. */
export const GONE = new Set([412200, 411836, 411624, 405028, 402585, 402401, 302357]);
export const albums = (): Album[] => (A ??= (JSON.parse(readFileSync(join(process.cwd(), 'src/generated/ih-quran/albums.json'), 'utf8')) as { albums: Album[] }).albums.filter((a) => !GONE.has(a.id)));
export const album = (id: number) => albums().find((a) => a.id === id);
export const readers = (a: Album) => a.by.filter((b) => b.kind === 'author').map((b) => b.title);
export const producers = (a: Album) => a.by.filter((b) => b.kind !== 'author').map((b) => b.title);
/** Plain continuous recitation: not an ayah-by-ayah translation, a teaching mushaf (each verse repeated for learners) or a ten-qiraat compilation. */
export const isContinuous = (a: Pick<Album, 'title'>) => !/ترجمة|المصحف المعلم|القراءات العشر|الختمة الزاهرة/.test(a.title);
export const isHaramain = (a: Album) => /الحرم|المكي|النبوي|تراويح/.test(a.title);
