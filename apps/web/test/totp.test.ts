import { describe, expect, it } from 'vitest';
import { b32decode, b32encode, codeAt, matchStep } from '../src/lib/totp';
// RFC 6238 appendix B, SHA-1, secret "12345678901234567890" (8-digit codes there; the last 6 digits are the 6-digit code).
const S = b32encode(Buffer.from('12345678901234567890'));
describe('totp', () => {
  it('base32 round trip', () => { expect(b32decode(S).toString()).toBe('12345678901234567890'); expect(S).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'); });
  it('RFC 6238 vectors', () => { expect(codeAt(S, Math.floor(59 / 30))).toBe('287082'); expect(codeAt(S, Math.floor(1111111109 / 30))).toBe('081804'); expect(codeAt(S, Math.floor(2000000000 / 30))).toBe('279037'); });
  it('accepts one step of drift, rejects others', () => { const now = 1111111109_000; expect(matchStep(S, '081804', now)).toBeGreaterThan(0); expect(matchStep(S, '081804', now + 30_000)).toBeGreaterThan(0); expect(matchStep(S, '081804', now + 90_000)).toBe(0); expect(matchStep(S, 'abc', now)).toBe(0); });
});
