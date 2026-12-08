import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { ContactSection } from './contact-section';
import { SiteSettings } from '../../../../core/models/site-settings.model';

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
  whyChooseUsItems: [],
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

describe('ContactSection', () => {
  let fixture: ComponentFixture<ContactSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactSection],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ContactSection);
  });

  it('shows a coming-soon message when nothing is configured', async () => {
    fixture.componentRef.setInput('settings', baseSettings);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.contact__empty')).toBeTruthy();
    expect(el.querySelector('.contact__list')).toBeNull();
  });

  it('renders clickable phone and whatsapp links when configured', async () => {
    fixture.componentRef.setInput('settings', {
      ...baseSettings,
      phone: '+962 7 1234 5678',
      whatsappNumber: '+962712345678',
    });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const telLink = el.querySelector('a[href^="tel:"]');
    const waLink = el.querySelector('a[href^="https://wa.me/"]');
    expect(telLink?.getAttribute('href')).toBe('tel:+962712345678');
    expect(waLink?.getAttribute('href')).toBe('https://wa.me/962712345678');
  });
});
