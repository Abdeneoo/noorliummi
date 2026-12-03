/** «لـ» before a name, written as Arabic spelling requires: «للحاج أحمد» (not «لـالحاج»), «لأحمد», «لمحمد». The name itself is not changed. */
export function forName(name: string): string { const n = name.trim(); return n.startsWith('ال') ? `لل${n.slice(2)}` : `ل${n}`; }

/** Sections of an athar page that its owner may reorder or hide. The dedication and the prophetic dua always come first. */
export const SECTIONS: Record<string, string> = { lantern: 'قنديل النور', audio: 'الدعاء المسموع', khatma: 'الختمة بصوت القارئ', read: 'السور والأذكار', picks: 'الأدعية والأحاديث المختارة', owner: 'دعاء صاحب الصفحة', tasbeeh: 'المسبحة' };
export type Sec = { key: string; hidden: boolean };
/** Stored as «lantern,-audio,read…» (a leading «-» hides the section). Unknown names are dropped and missing ones appended, so every section is always listed once. */
export function parseLayout(s: string | null | undefined): Sec[] {
  const out: Sec[] = [];
  for (const raw of (s ?? '').split(',')) { const hidden = raw.startsWith('-'); const key = hidden ? raw.slice(1) : raw; if (key in SECTIONS && !out.some((x) => x.key === key)) out.push({ key, hidden }); }
  for (const key of Object.keys(SECTIONS)) if (!out.some((x) => x.key === key)) out.push({ key, hidden: false });
  return out;
}
export const layoutString = (l: Sec[]) => l.map((x) => (x.hidden ? `-${x.key}` : x.key)).join(',');
/** Hadith collections offered for an athar page: short, complete books already published on the site. */
export const HADITH_BOOKS: [string, string][] = [['qudsi', 'الأربعون القدسية'], ['dehlawi', 'أربعون الدهلوي']];
export const hadithRef = (bookIndex: number, n: number) => (bookIndex + 1) * 1000 + n;
export const splitHadithRef = (ref: number) => ({ book: HADITH_BOOKS[Math.floor(ref / 1000) - 1]?.[0], title: HADITH_BOOKS[Math.floor(ref / 1000) - 1]?.[1], n: ref % 1000 });
