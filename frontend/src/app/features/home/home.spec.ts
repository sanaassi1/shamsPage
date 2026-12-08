import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../environments/environment';
import { Home } from './home';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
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

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  // The translate pipe used by the loading-indicator/error-state templates triggers the
  // TranslateHttpLoader to fetch the active language file over HttpClient. Flush it
  // whenever it is outstanding so it never trips httpMock.verify().
  function flushTranslations(): void {
    httpMock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
  }

  it('shows a loading indicator, then the page sections once data arrives', async () => {
    fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    flushTranslations();

    expect((fixture.nativeElement as HTMLElement).querySelector('.loading-indicator')).toBeTruthy();

    httpMock.expectOne(`${environment.apiBaseUrl}/site-settings`).flush({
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
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/products/featured`).flush([]);

    await fixture.whenStable();
    fixture.detectChanges();
    flushTranslations();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-hero-section')).toBeTruthy();
    expect(el.querySelector('app-contact-section')).toBeTruthy();
  });

  it('shows an error state when either request fails', async () => {
    fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    flushTranslations();

    // Flush the still-healthy request first: once it completes normally, forkJoin has
    // nothing left to cancel when the other source errors, so the error flush below can't
    // land on a request forkJoin has already unsubscribed from.
    httpMock.expectOne(`${environment.apiBaseUrl}/products/featured`).flush([]);
    httpMock.expectOne(`${environment.apiBaseUrl}/site-settings`).flush('fail', {
      status: 500,
      statusText: 'Server Error',
    });

    await fixture.whenStable();
    fixture.detectChanges();
    flushTranslations();

    expect((fixture.nativeElement as HTMLElement).querySelector('.error-state')).toBeTruthy();
  });
});
