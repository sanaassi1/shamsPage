import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { WhyChooseUsSection } from './why-choose-us-section';
import { SiteSettings } from '../../../../core/models/site-settings.model';
import { Icon } from '../../../../shared/icon/icon';
import { LanguageService } from '../../../../core/services/language.service';

const baseSettings: SiteSettings = {
  heroHeadlineAr: null,
  heroHeadlineEn: null,
  heroSubtitleAr: null,
  heroSubtitleEn: null,
  heroCtaAr: null,
  heroCtaEn: null,
  heroImageUrl: null,
  aboutTextAr: null,
  aboutTextEn: null,
  aboutImageUrl: null,
  whyTitleAr: null,
  whyTitleEn: null,
  whyChooseUsItems: [
    {
      id: 'w1',
      iconKey: 'QUALITY',
      titleAr: 'جودة',
      titleEn: 'Quality',
      descriptionAr: null,
      descriptionEn: null,
      displayOrder: 1,
    },
    {
      id: 'w2',
      iconKey: 'SPEED',
      titleAr: 'سرعة',
      titleEn: 'Speed',
      descriptionAr: null,
      descriptionEn: null,
      displayOrder: 2,
    },
  ],
  footerTextAr: null,
  footerTextEn: null,
  phone: null,
  whatsappNumber: null,
  instagramUrl: null,
  facebookUrl: null,
  addressAr: null,
  addressEn: null,
  googleMapsUrl: null,
};

describe('WhyChooseUsSection', () => {
  let fixture: ComponentFixture<WhyChooseUsSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WhyChooseUsSection],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
        // Pin the language explicitly: this test asserts the English-named field is
        // selected, which should hold regardless of the app's current default language.
        { provide: LanguageService, useValue: { currentLanguage: () => 'en' } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(WhyChooseUsSection);
  });

  it('renders one item per why-choose-us entry with its icon', async () => {
    fixture.componentRef.setInput('settings', baseSettings);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Quality');
    expect(el.textContent).toContain('Speed');

    const icons = fixture.debugElement.queryAll(By.directive(Icon));
    expect(icons.length).toBe(2);
    expect(icons[0].componentInstance.name()).toBe('quality'); // item 0: iconKey 'QUALITY'
    expect(icons[1].componentInstance.name()).toBe('speed'); // item 1: iconKey 'SPEED'
  });

  it('renders nothing when there are no items', async () => {
    fixture.componentRef.setInput('settings', { ...baseSettings, whyChooseUsItems: [] });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.why')).toBeNull();
  });
});
