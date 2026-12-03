import 'server-only';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Photos of athar pages: one small JPEG per page, kept outside the web root and served only through the API (after approval). */
export const MAX_PHOTO = 600_000;
const dir = () => join(process.env.NOOR_HOME ?? '/opt/noorliummi', 'athar-photos');
const file = (id: number) => join(dir(), `${id}.jpg`);

/**
 * Accepts only a baseline/progressive JPEG and removes its metadata segments (EXIF with GPS position, comments, colour
 * profiles) by copying every segment except APP1–APP15 and COM. Returns null when the bytes are not a well-formed JPEG.
 */
export function cleanJpeg(b: Buffer): Buffer | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const out: Buffer[] = [b.subarray(0, 2)]; let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xda) { out.push(b.subarray(i)); return Buffer.concat(out); } // start of scan: the image data follows to the end
    if (m === 0xd8 || m === 0xd9 || (m >= 0xd0 && m <= 0xd7)) return null;
    const len = b.readUInt16BE(i + 2); if (len < 2 || i + 2 + len > b.length) return null;
    const meta = (m >= 0xe1 && m <= 0xef) || m === 0xfe;
    if (!meta) out.push(b.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return null;
}
export async function writePhoto(id: number, data: Buffer): Promise<void> { await mkdir(dir(), { recursive: true }); await writeFile(file(id), data, { mode: 0o640 }); }
export async function readPhoto(id: number): Promise<Buffer | null> { try { return await readFile(file(id)); } catch { return null; } }
export async function dropPhoto(id: number): Promise<void> { try { await unlink(file(id)); } catch { /* no photo */ } }
