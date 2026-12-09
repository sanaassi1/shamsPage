import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { HeroSection } from './hero-section';
import { SiteSettings } from '../../../../core/models/site-settings.model';

const emptySettings: SiteSettings = {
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

describe('HeroSection', () => {
  let fixture: ComponentFixture<HeroSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroSection],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeroSection);
  });

  it('falls back to the generic headline/subtitle/CTA when the admin has not configured them', async () => {
    fixture.componentRef.setInput('settings', emptySettings);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.media-placeholder')).toBeTruthy();
    expect(el.querySelector('a[href="/categories"]')).toBeTruthy();
    expect(el.textContent).toContain('home.hero.fallbackSubtitle');
  });

  it('renders the admin-configured headline/subtitle/CTA/image when present', async () => {
    fixture.componentRef.setInput('settings', {
      ...emptySettings,
      heroHeadlineEn: 'Printing done right',
      heroSubtitleEn: 'Quality you can see',
      heroCtaEn: 'See our work',
      heroImageUrl: 'https://example.com/hero.jpg',
    });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Printing done right');
    expect(el.textContent).toContain('Quality you can see');
    expect(el.textContent).toContain('See our work');
    expect(el.querySelector('img.hero__image')?.getAttribute('src')).toBe('https://example.com/hero.jpg');
  });
});
