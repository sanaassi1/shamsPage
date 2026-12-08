import { LocalizedTextPipe } from './localized-text.pipe';

describe('LocalizedTextPipe', () => {
  const pipe = new LocalizedTextPipe();

  it('returns the Arabic value when the language is ar', () => {
    expect(pipe.transform('أ', 'A', 'ar')).toBe('أ');
  });

  it('returns the English value when the language is en', () => {
    expect(pipe.transform('أ', 'A', 'en')).toBe('A');
  });

  it('falls back to the other language when the primary one is empty', () => {
    expect(pipe.transform(null, 'A', 'ar')).toBe('A');
    expect(pipe.transform('', 'A', 'ar')).toBe('A');
    expect(pipe.transform('أ', null, 'en')).toBe('أ');
  });

  it('returns null when neither language has content', () => {
    expect(pipe.transform(null, null, 'en')).toBeNull();
    expect(pipe.transform('  ', '', 'ar')).toBeNull();
  });
});
