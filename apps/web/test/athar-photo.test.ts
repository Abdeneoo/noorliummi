import { describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { cleanJpeg } from '@/lib/athar-photo';

const seg = (m: number, body: number[]) => Buffer.from([0xff, m, ((body.length + 2) >> 8) & 255, (body.length + 2) & 255, ...body]);
const jpeg = (...parts: Buffer[]) => Buffer.concat([Buffer.from([0xff, 0xd8]), ...parts, Buffer.from([0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9])]);

describe('athar photo', () => {
  it('removes EXIF and comment segments and keeps the picture data', () => {
    const exif = seg(0xe1, [...Buffer.from('Exif GPS 24.7,46.6')]); const dqt = seg(0xdb, [1, 2, 3]); const com = seg(0xfe, [...Buffer.from('note')]);
    const out = cleanJpeg(jpeg(seg(0xe0, [74, 70, 73, 70]), exif, dqt, com))!;
    expect(out.includes(Buffer.from('GPS'))).toBe(false); expect(out.includes(Buffer.from('note'))).toBe(false);
    expect(out.includes(dqt)).toBe(true); expect(out.subarray(-2)).toEqual(Buffer.from([0xff, 0xd9]));
  });
  it('refuses files that are not a well-formed JPEG', () => {
    expect(cleanJpeg(Buffer.from('<svg onload=alert(1)>'))).toBeNull();
    expect(cleanJpeg(Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]))).toBeNull();
    expect(cleanJpeg(Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 1]))).toBeNull();
  });
});
