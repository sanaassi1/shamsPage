import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { AboutSection } from './about-section';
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

describe('AboutSection', () => {
  let fixture: ComponentFixture<AboutSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AboutSection],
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
    fixture = TestBed.createComponent(AboutSection);
  });

  it('renders nothing when there is no about text in either language', async () => {
    fixture.componentRef.setInput('settings', baseSettings);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.about')).toBeNull();
  });

  it('renders the about text and image when configured', async () => {
    fixture.componentRef.setInput('settings', {
      ...baseSettings,
      aboutTextEn: 'We print things well.',
      aboutImageUrl: 'https://example.com/about.jpg',
    });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('We print things well.');
    expect(el.querySelector('img.about__image')?.getAttribute('src')).toBe('https://example.com/about.jpg');
  });

  it('renders meaningful alt text on the about image, not an empty string', async () => {
    fixture.componentRef.setInput('settings', {
      ...baseSettings,
      aboutTextEn: 'We print things well.',
      aboutImageUrl: 'https://example.com/about.jpg',
    });
    await fixture.whenStable();

    const img = (fixture.nativeElement as HTMLElement).querySelector('img.about__image') as HTMLImageElement;
    expect(img.alt).not.toBe('');
    expect(img.alt).toBe('home.about.imageAlt');
  });
});
