import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { of } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CategoryDetail } from './category-detail';
import { LanguageService } from '../../core/services/language.service';

function flushTranslations(mock: HttpTestingController, translations: object = {}): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush(translations));
}

describe('CategoryDetail', () => {
  let fixture: ComponentFixture<CategoryDetail>;
  let httpMock: HttpTestingController;

  async function setup(categoryId: string | null, translations: object = {}): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CategoryDetail],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap(categoryId ? { categoryId } : {})) },
        },
        // Pin the language explicitly: the one test that asserts localized text expects
        // the English-named field, which should hold regardless of the app's default.
        { provide: LanguageService, useValue: { currentLanguage: () => 'en' } },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CategoryDetail);
    fixture.detectChanges();
    flushTranslations(httpMock, translations);
  }

  afterEach(() => httpMock.verify({ ignoreCancelled: true }));

  it('renders the category name and its products', async () => {
    await setup('cat-1');

    httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1`).flush({
      id: 'cat-1',
      nameAr: 'فئة',
      nameEn: 'Banners',
      descriptionAr: null,
      descriptionEn: null,
      imageUrl: null,
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1/products`).flush([
      { id: 'p1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, mainImageUrl: null },
    ]);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Banners');
    expect(el.querySelectorAll('app-product-card').length).toBe(1);
  });

  it('shows an empty state when the category has no products', async () => {
    await setup('cat-1', { categoryDetail: { empty: 'No products in this category yet.' } });

    httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1`).flush({
      id: 'cat-1',
      nameAr: 'فئة',
      nameEn: 'Banners',
      descriptionAr: null,
      descriptionEn: null,
      imageUrl: null,
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1/products`).flush([]);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.empty-state')).toBeTruthy();
    expect(el.textContent).toContain('No products in this category yet.');
  });

  it('shows a not-found state on a 404', async () => {
    await setup('missing', { categoryDetail: { notFound: 'This category could not be found.' } });

    // forkJoin unsubscribes its sibling source the instant the first one errors, so the
    // products request becomes cancelled — attempting to flush it afterward would throw
    // "Cannot flush a cancelled request". Flush only the category request; do not also
    // expectOne+flush the products endpoint here. The cancelled request still shows up in
    // httpMock's open list, so afterEach uses verify({ ignoreCancelled: true }) to tolerate it.
    httpMock.expectOne(`${environment.apiBaseUrl}/categories/missing`).flush('not found', {
      status: 404,
      statusText: 'Not Found',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('This category could not be found.');
  });

  it('shows a not-found state when the route has no id param', async () => {
    await setup(null, { categoryDetail: { notFound: 'This category could not be found.' } });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'This category could not be found.',
    );
  });
});
