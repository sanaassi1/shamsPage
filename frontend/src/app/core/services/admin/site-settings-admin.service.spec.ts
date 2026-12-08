import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { SiteSettingsAdminService } from './site-settings-admin.service';
import { SiteSettingsAdmin } from '../../models/admin/site-settings-admin.model';

const sample: SiteSettingsAdmin = {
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
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('SiteSettingsAdminService', () => {
  let service: SiteSettingsAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), SiteSettingsAdminService],
    });
    service = TestBed.inject(SiteSettingsAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('gets admin site settings', () => {
    service.getAdmin().subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    expect(req.request.method).toBe('GET');
    req.flush(sample);
  });

  it('updates site settings', () => {
    service
      .update({
        heroHeadlineAr: null,
        heroHeadlineEn: 'Welcome',
        heroSubtitleAr: null,
        heroSubtitleEn: null,
        heroCtaAr: null,
        heroCtaEn: null,
        aboutTextAr: null,
        aboutTextEn: null,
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
      })
      .subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.heroHeadlineEn).toBe('Welcome');
    req.flush(sample);
  });

  it('uploads the hero image', () => {
    const file = new File(['x'], 'hero.jpg');
    service.uploadHeroImage(file).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings/hero-image`);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush(sample);
  });

  it('uploads the about image', () => {
    const file = new File(['x'], 'about.jpg');
    service.uploadAboutImage(file).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings/about-image`);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush(sample);
  });
});
