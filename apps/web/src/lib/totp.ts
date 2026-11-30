import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
/** Time-based one-time codes (RFC 6238: HMAC-SHA1, 6 digits, 30 seconds), as every authenticator app produces. */
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function b32encode(buf: Buffer): string { let bits = 0, v = 0, out = ''; for (const b of buf) { v = (v << 8) | b; bits += 8; while (bits >= 5) { out += A[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) out += A[(v << (5 - bits)) & 31]; return out; }
export function b32decode(s: string): Buffer { let bits = 0, v = 0; const out: number[] = []; for (const c of s.toUpperCase().replace(/[^A-Z2-7]/g, '')) { v = (v << 5) | A.indexOf(c); bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(out); }
export const newSecret = () => b32encode(randomBytes(20));
export function codeAt(secret: string, step: number): string {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', b32decode(secret)).update(msg).digest(); const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}
/** The time step a code belongs to (now, or one step either side for clock drift), or 0 when the code is wrong. */
export function matchStep(secret: string, code: string, now = Date.now()): number {
  const c = String(code ?? '').replace(/\s/g, ''); if (!/^\d{6}$/.test(c)) return 0;
  const t = Math.floor(now / 30000);
  for (const d of [0, -1, 1]) { const a = Buffer.from(codeAt(secret, t + d)); const b = Buffer.from(c); if (a.length === b.length && timingSafeEqual(a, b)) return t + d; }
  return 0;
}
export const otpauth = (secret: string, label: string) => `otpauth://totp/${encodeURIComponent('Noor Li Ummi')}:${encodeURIComponent(label)}?secret=${secret}&issuer=${encodeURIComponent('Noor Li Ummi')}&algorithm=SHA1&digits=6&period=30`;
