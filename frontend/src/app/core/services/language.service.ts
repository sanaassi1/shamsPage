import { Injectable, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type AppLanguage = 'en' | 'ar';

const STORAGE_KEY = 'shams-printing-lang';
const RTL_LANGUAGES: readonly AppLanguage[] = ['ar'];

@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly currentLanguage = signal<AppLanguage>('ar');

  constructor(private readonly translateService: TranslateService) {}

  /** Reads the persisted language (if any) and applies it. Call once at app startup. */
  initialize(): void {
    const stored = this.readStoredLanguage();
    this.applyLanguage(stored ?? 'ar');
  }

  setLanguage(language: AppLanguage): void {
    this.applyLanguage(language);
    this.storeLanguage(language);
  }

  isRtl(language: AppLanguage = this.currentLanguage()): boolean {
    return RTL_LANGUAGES.includes(language);
  }

  private applyLanguage(language: AppLanguage): void {
    this.currentLanguage.set(language);
    this.translateService.use(language);
    document.documentElement.lang = language;
    document.documentElement.dir = this.isRtl(language) ? 'rtl' : 'ltr';
  }

  private readStoredLanguage(): AppLanguage | null {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'en' || value === 'ar' ? value : null;
    } catch {
      // localStorage can throw in privacy-restricted contexts (e.g. disabled storage) — fall back silently.
      return null;
    }
  }

  private storeLanguage(language: AppLanguage): void {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Non-fatal: the language still applies for this session, it just won't persist across visits.
    }
  }
}
