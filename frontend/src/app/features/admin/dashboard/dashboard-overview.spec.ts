import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../../environments/environment';
import { DashboardOverview } from './dashboard-overview';
import { DashboardSummary } from '../../../core/models/admin/dashboard-summary.model';
import { LanguageService } from '../../../core/services/language.service';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

describe('DashboardOverview', () => {
  let fixture: ComponentFixture<DashboardOverview>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardOverview],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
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

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('shows loading, then the summary once it resolves', async () => {
    fixture = TestBed.createComponent(DashboardOverview);
    fixture.detectChanges();
    flushTranslations(httpMock);

    expect((fixture.nativeElement as HTMLElement).querySelector('.loading-indicator')).toBeTruthy();

    const summary: DashboardSummary = {
      totalCategories: 3,
      totalProducts: 12,
      recentProducts: [
        {
          id: 'p1',
          categoryId: 'c1',
          categoryNameEn: 'Banners',
          nameAr: 'أ',
          nameEn: 'Widget',
          descriptionAr: null,
          descriptionEn: null,
          isFeatured: false,
          isActive: true,
          displayOrder: 0,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
          images: [],
        },
      ],
      featuredProducts: [],
    };
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/dashboard/summary`).flush(summary);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('3');
    expect(el.textContent).toContain('12');
    expect(el.textContent).toContain('Widget');
  });

  it('shows an error state when the request fails', async () => {
    fixture = TestBed.createComponent(DashboardOverview);
    fixture.detectChanges();
    flushTranslations(httpMock);

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/dashboard/summary`).flush('fail', {
      status: 500,
      statusText: 'Server Error',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.error-state')).toBeTruthy();
  });
});
