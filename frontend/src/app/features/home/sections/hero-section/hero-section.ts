import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { SiteSettings } from '../../../../core/models/site-settings.model';
import { LanguageService } from '../../../../core/services/language.service';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';

@Component({
  selector: 'app-hero-section',
  imports: [RouterLink, TranslatePipe, LocalizedTextPipe],
  templateUrl: './hero-section.html',
  styleUrl: './hero-section.scss',
})
export class HeroSection {
  readonly settings = input.required<SiteSettings>();

  constructor(readonly languageService: LanguageService) {}
}
