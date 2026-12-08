import { Component, computed, input } from '@angular/core';

import { SiteSettings } from '../../../../core/models/site-settings.model';
import { LanguageService } from '../../../../core/services/language.service';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';

@Component({
  selector: 'app-about-section',
  imports: [LocalizedTextPipe],
  templateUrl: './about-section.html',
  styleUrl: './about-section.scss',
})
export class AboutSection {
  readonly settings = input.required<SiteSettings>();

  readonly hasContent = computed(() => {
    const s = this.settings();
    return Boolean(s.aboutTextAr?.trim() || s.aboutTextEn?.trim());
  });

  constructor(readonly languageService: LanguageService) {}
}
