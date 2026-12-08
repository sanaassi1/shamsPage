import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { vi } from 'vitest';

import { LanguageService } from './language.service';

const STORAGE_KEY = 'shams-printing-lang';

describe('LanguageService', () => {
  let service: LanguageService;
  let translateUseSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('lang');
    document.documentElement.removeAttribute('dir');
    translateUseSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [{ provide: TranslateService, useValue: { use: translateUseSpy } }],
    });

    service = TestBed.inject(LanguageService);
  });

  afterEach(() => localStorage.clear());

  it('defaults to English and LTR when nothing is stored', () => {
    service.initialize();

    expect(service.currentLanguage()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(translateUseSpy).toHaveBeenCalledWith('en');
  });

  it('reads a previously stored language on initialize', () => {
    localStorage.setItem(STORAGE_KEY, 'ar');

    service.initialize();

    expect(service.currentLanguage()).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(translateUseSpy).toHaveBeenCalledWith('ar');
  });

  it('ignores an invalid stored value and falls back to English', () => {
    localStorage.setItem(STORAGE_KEY, 'fr');

    service.initialize();

    expect(service.currentLanguage()).toBe('en');
  });

  it('setLanguage updates the signal, the DOM, and persists the choice', () => {
    service.setLanguage('ar');

    expect(service.currentLanguage()).toBe('ar');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('ar');
    expect(translateUseSpy).toHaveBeenCalledWith('ar');
  });

  it('isRtl reports true only for Arabic', () => {
    expect(service.isRtl('ar')).toBe(true);
    expect(service.isRtl('en')).toBe(false);

    service.setLanguage('ar');
    expect(service.isRtl()).toBe(true);
  });
});
