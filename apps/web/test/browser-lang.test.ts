import { describe, expect, it } from 'vitest';
import { browserLang, homeTarget } from '../src/middleware';
import { hasPage, lp, samePage, switchPath } from '../src/lib/i18n';
describe('browserLang', () => {
  it('keeps Arabic when Arabic is anywhere in the list', () => { expect(browserLang('en-US,en;q=0.9,ar;q=0.8').ar).toBe(true); expect(browserLang(null).ar).toBe(true); });
  it('picks the heaviest language', () => { expect(browserLang('en;q=0.5,tr-TR;q=0.9')).toEqual({ lang: 'tr', ar: false }); expect(browserLang('id-ID').lang).toBe('id'); });
});
describe('always Arabic first', () => {
  it('the home page moves nobody without an explicit choice', () => { expect(homeTarget(undefined)).toBeNull(); expect(homeTarget('ar')).toBeNull(); expect(homeTarget('xx')).toBeNull(); });
  it('an explicit choice is remembered', () => { expect(homeTarget('en')).toBe('/en'); expect(homeTarget('ur')).toBe('/ur'); });
});
describe('language switch never links to a missing page', () => {
  it('same page when it exists', () => { expect(samePage('/quran/2', 'en')).toBe('/en/quran/2'); expect(samePage('/en/quran/2', 'ar')).toBe('/quran/2'); expect(samePage('/sections', 'en')).toBe('/en/sections'); });
  it('a book chapter only where that language has the book and the chapter', () => {
    expect(switchPath('/books/udhiya/10', 'tr')).toBe('/tr');
    expect(switchPath('/tr/books/namaz-kilis-sekli/71', 'ar')).toBe('/');
    expect(samePage('/tr/books/namaz-kilis-sekli/71', 'tr')).toBe('/tr/books/namaz-kilis-sekli/71');
    expect(hasPage('tr', '/books/namaz-kilis-sekli/105')).toBe(false);
    expect(hasPage('ar', '/books/udhiya/12')).toBe(true);
    expect(hasPage('ar', '/books/udhiya/13')).toBe(false);
  });
  it('home when it does not', () => { expect(samePage('/quran/2/words', 'en')).toBeNull(); expect(switchPath('/quran/2/words', 'en')).toBe('/en'); expect(switchPath('/fiqh/taharah', 'en')).toBe('/en'); expect(switchPath('/gharib/2', 'tr')).toBe('/tr'); });
  it('lp falls back to a page that exists', () => { expect(lp('tr', '/sadaqah')).toBe('/en/sadaqah'); expect(lp('en', '/fiqh')).toBe('/fiqh'); expect(hasPage('en', '/sections')).toBe(true); expect(hasPage('en', '/gharib')).toBe(false); });
});
