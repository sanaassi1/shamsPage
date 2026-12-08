import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { SiteSettings } from '../../../../core/models/site-settings.model';
import { LanguageService } from '../../../../core/services/language.service';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';
import { Icon } from '../../../../shared/icon/icon';

@Component({
  selector: 'app-contact-section',
  imports: [TranslatePipe, LocalizedTextPipe, Icon],
  templateUrl: './contact-section.html',
  styleUrl: './contact-section.scss',
})
export class ContactSection {
  readonly settings = input.required<SiteSettings>();

  readonly hasAnyContactInfo = computed(() => {
    const s = this.settings();
    return Boolean(
      s.phone || s.whatsappNumber || s.instagramUrl || s.facebookUrl || s.addressAr || s.addressEn || s.googleMapsUrl,
    );
  });

  constructor(readonly languageService: LanguageService) {}

  whatsappLink(whatsappNumber: string): string {
    const digitsOnly = whatsappNumber.replace(/[^\d]/g, '');
    return `https://wa.me/${digitsOnly}`;
  }

  telLink(phone: string): string {
    return `tel:${phone.replace(/\s+/g, '')}`;
  }
}
