import { describe, expect, it } from 'vitest';
import { browserLang } from '../src/middleware';
describe('browserLang', () => {
  it('keeps Arabic when Arabic is anywhere in the list', () => { expect(browserLang('en-US,en;q=0.9,ar;q=0.8').ar).toBe(true); expect(browserLang(null).ar).toBe(true); });
  it('picks the heaviest language', () => { expect(browserLang('en;q=0.5,tr-TR;q=0.9')).toEqual({ lang: 'tr', ar: false }); expect(browserLang('id-ID').lang).toBe('id'); });
});
