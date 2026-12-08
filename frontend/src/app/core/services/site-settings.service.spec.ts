import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { SiteSettingsService } from './site-settings.service';
import { SiteSettings } from '../models/site-settings.model';

describe('SiteSettingsService', () => {
  let service: SiteSettingsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), SiteSettingsService],
    });
    service = TestBed.inject(SiteSettingsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetches site settings from /site-settings', () => {
    const payload: SiteSettings = {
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

    let result: SiteSettings | undefined;
    service.getSettings().subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/site-settings`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });
});
