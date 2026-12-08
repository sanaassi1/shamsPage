import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../../environments/environment';
import { SiteSettingsForm } from './site-settings-form';
import { SiteSettingsAdmin } from '../../../core/models/admin/site-settings-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const sample: SiteSettingsAdmin = {
  heroHeadlineAr: null,
  heroHeadlineEn: 'Welcome',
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
    { id: 'w1', iconKey: 'QUALITY', titleAr: 'جودة', titleEn: 'Quality', descriptionAr: null, descriptionEn: null, displayOrder: 1 },
    { id: 'w2', iconKey: 'VARIETY', titleAr: 'تنوع', titleEn: 'Variety', descriptionAr: null, descriptionEn: null, displayOrder: 2 },
    { id: 'w3', iconKey: 'DETAIL', titleAr: 'دقة', titleEn: 'Detail', descriptionAr: null, descriptionEn: null, displayOrder: 3 },
    { id: 'w4', iconKey: 'SPEED', titleAr: 'سرعة', titleEn: 'Speed', descriptionAr: null, descriptionEn: null, displayOrder: 4 },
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
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('SiteSettingsForm', () => {
  let fixture: ComponentFixture<SiteSettingsForm>;
  let httpMock: HttpTestingController;

  async function setup(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [SiteSettingsForm],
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

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SiteSettingsForm);
    fixture.detectChanges();
    flushTranslations(httpMock);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`).flush(sample);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => httpMock.verify());

  it('loads settings and patches the form, including all 4 Why Choose Us items', async () => {
    await setup();
    const raw = fixture.componentInstance.form.getRawValue();
    expect(raw.heroHeadlineEn).toBe('Welcome');
    expect(raw.whyChooseUsItems.length).toBe(4);
    expect(raw.whyChooseUsItems[0].titleEn).toBe('Quality');
    expect(raw.whyChooseUsItems[3].iconKey).toBe('SPEED');
  });

  it('submits the update payload preserving each why-choose-us item id', async () => {
    await setup();
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.whyChooseUsItems).toEqual([
      { id: 'w1', iconKey: 'QUALITY', titleAr: 'جودة', titleEn: 'Quality', descriptionAr: null, descriptionEn: null, displayOrder: 0 },
      { id: 'w2', iconKey: 'VARIETY', titleAr: 'تنوع', titleEn: 'Variety', descriptionAr: null, descriptionEn: null, displayOrder: 1 },
      { id: 'w3', iconKey: 'DETAIL', titleAr: 'دقة', titleEn: 'Detail', descriptionAr: null, descriptionEn: null, displayOrder: 2 },
      { id: 'w4', iconKey: 'SPEED', titleAr: 'سرعة', titleEn: 'Speed', descriptionAr: null, descriptionEn: null, displayOrder: 3 },
    ]);
    req.flush(sample);
  });

  it('shows a validation error for an invalid phone number', async () => {
    await setup();
    fixture.componentInstance.form.controls.phone.setValue('not-a-phone');
    fixture.componentInstance.form.controls.phone.markAsTouched();
    fixture.detectChanges();

    expect(fixture.componentInstance.form.controls.phone.invalid).toBe(true);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.site-settings-form__field-error'),
    ).toBeTruthy();
  });

  it('shows a visible error message when a validation error targets a field with no dedicated error span', async () => {
    await setup();
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    req.flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        fieldErrors: [{ field: 'aboutTextEn', message: 'Too long' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    // aboutTextEn has no dedicated error span in the template, so the generic banner must
    // surface instead — otherwise the failure would be completely silent.
    expect(fixture.componentInstance.fieldErrors()['aboutTextEn']).toBe('Too long');
    expect(fixture.componentInstance.errorKey()).toBe('admin.common.unexpectedError');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.site-settings-form__error'),
    ).toBeTruthy();
  });

  it('does not show the generic banner when the validation error targets a rendered field', async () => {
    await setup();
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    req.flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        fieldErrors: [{ field: 'instagramUrl', message: 'Must be a valid URL' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(fixture.componentInstance.errorKey()).toBeNull();
    const errorSpans = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.site-settings-form__field-error',
    );
    expect(Array.from(errorSpans).some((el) => el.textContent === 'Must be a valid URL')).toBe(true);
  });

  it('shows an error message when a why-choose-us title field is touched and empty', async () => {
    await setup();
    const titleControl = fixture.componentInstance.whyChooseUsItemsArray.at(0).controls.titleEn;
    titleControl.setValue('');
    titleControl.markAsTouched();
    fixture.detectChanges();

    expect(titleControl.invalid).toBe(true);
    const errorSpans = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.site-settings-form__field-error'),
    );
    expect(errorSpans.length).toBeGreaterThan(0);
  });

  it('renders a backend validation error for a why-choose-us item title field', async () => {
    await setup();
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    req.flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        fieldErrors: [{ field: 'whyChooseUsItems[0].titleAr', message: 'Title required' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(fixture.componentInstance.errorKey()).toBeNull();
    const errorSpans = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.site-settings-form__field-error',
    );
    expect(Array.from(errorSpans).some((el) => el.textContent === 'Title required')).toBe(true);
  });

  it('uploads the hero image', async () => {
    await setup();

    const file = new File(['x'], 'hero.jpg');
    fixture.componentInstance.onHeroImageSelected(file);

    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/site-settings/hero-image`)
      .flush({ ...sample, heroImageUrl: 'https://example.com/hero.jpg' });

    await fixture.whenStable();
    expect(fixture.componentInstance.settings()?.heroImageUrl).toBe('https://example.com/hero.jpg');
  });
});
