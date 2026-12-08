import { Component, input } from '@angular/core';

import { SiteSettings, WhyChooseUsIconKey } from '../../../../core/models/site-settings.model';
import { LanguageService } from '../../../../core/services/language.service';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';
import { Icon, IconName } from '../../../../shared/icon/icon';

const ICON_BY_KEY: Partial<Record<WhyChooseUsIconKey, IconName>> = {
  QUALITY: 'quality',
  VARIETY: 'variety',
  DETAIL: 'detail',
  SPEED: 'speed',
};

@Component({
  selector: 'app-why-choose-us-section',
  imports: [LocalizedTextPipe, Icon],
  templateUrl: './why-choose-us-section.html',
  styleUrl: './why-choose-us-section.scss',
})
export class WhyChooseUsSection {
  readonly settings = input.required<SiteSettings>();

  constructor(readonly languageService: LanguageService) {}

  iconNameFor(iconKey: WhyChooseUsIconKey): IconName {
    return ICON_BY_KEY[iconKey] ?? 'quality';
  }
}
