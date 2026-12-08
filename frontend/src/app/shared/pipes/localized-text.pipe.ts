import { Pipe, PipeTransform } from '@angular/core';

import { AppLanguage } from '../../core/services/language.service';

@Pipe({ name: 'localized' })
export class LocalizedTextPipe implements PipeTransform {
  transform(
    ar: string | null | undefined,
    en: string | null | undefined,
    lang: AppLanguage,
  ): string | null {
    const primary = lang === 'ar' ? ar : en;
    const secondary = lang === 'ar' ? en : ar;

    if (primary && primary.trim().length > 0) {
      return primary;
    }
    if (secondary && secondary.trim().length > 0) {
      return secondary;
    }
    return null;
  }
}
