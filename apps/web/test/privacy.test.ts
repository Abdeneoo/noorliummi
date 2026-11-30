import { describe, expect, it } from 'vitest';
import { CONTENT, COOKIES, FEATURES, SHORT, THIRD } from '../src/content/privacy';
describe('privacy text', () => {
  it('every statement exists in both languages', () => {
    const all = [...SHORT, ...COOKIES, ...CONTENT, ...THIRD.flatMap((t) => [t.name, t.text]), ...FEATURES.flatMap((f) => [f.name, f.what, f.keep, f.who, f.del])];
    for (const t of all) { expect(t.ar.trim().length).toBeGreaterThan(3); expect(t.en.trim().length).toBeGreaterThan(3); }
  });
  it('the English text never denies that accounts exist', () => { const en = JSON.stringify([SHORT, FEATURES]).toLowerCase(); expect(en).not.toContain('no accounts'); expect(en).toContain('account (optional)'); });
});
