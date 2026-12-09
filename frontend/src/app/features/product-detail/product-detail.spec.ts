import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { of } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ProductDetail } from './product-detail';
import { LanguageService } from '../../core/services/language.service';

function flushTranslations(mock: HttpTestingController, translations: object = {}): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush(translations));
}

describe('ProductDetail', () => {
  let fixture: ComponentFixture<ProductDetail>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
      observe(): void {
        return;
      }
      unobserve(): void {
        return;
      }
      disconnect(): void {
        return;
      }
    };
    Element.prototype.scrollIntoView = () => undefined;
  });

  async function setup(productId: string | null, translations: object = {}): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ProductDetail],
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
          useValue: { paramMap: of(convertToParamMap(productId ? { productId } : {})) },
        },
        // Pin the language explicitly: the test that asserts localized text expects the
        // English-named field, which should hold regardless of the app's default.
        { provide: LanguageService, useValue: { currentLanguage: () => 'en' } },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductDetail);
    fixture.detectChanges();
    flushTranslations(httpMock, translations);
  }

  afterEach(() => httpMock.verify());

  it('renders the product name, description, breadcrumb, and carousel', async () => {
    await setup('p1');

    httpMock.expectOne(`${environment.apiBaseUrl}/products/p1`).flush({
      id: 'p1',
      nameAr: 'منتج',
      nameEn: 'Widget',
      descriptionAr: null,
      descriptionEn: 'A fine widget',
      category: { id: 'cat-1', nameAr: 'فئة', nameEn: 'Banners' },
      imageUrls: ['https://example.com/a.jpg', 'https://example.com/b.jpg'],
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Widget');
    expect(el.textContent).toContain('A fine widget');
    expect(el.querySelector('a[href="/categories/cat-1"]')?.textContent).toContain('Banners');
    expect(el.querySelector('app-image-carousel')).toBeTruthy();
  });

  it('shows a not-found state on a 404', async () => {
    await setup('missing', {
      productDetail: { notFound: 'This product could not be found.' },
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/products/missing`).flush('not found', {
      status: 404,
      statusText: 'Not Found',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'This product could not be found.',
    );
  });

  it('shows a not-found state when the route has no id param', async () => {
    await setup(null, { productDetail: { notFound: 'This product could not be found.' } });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'This product could not be found.',
    );
  });
});
