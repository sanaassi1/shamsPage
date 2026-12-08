import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../../environments/environment';
import { FeaturedProducts } from './featured-products';
import { ProductAdmin } from '../../../core/models/admin/product-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

function makeProduct(overrides: Partial<ProductAdmin>): ProductAdmin {
  return {
    id: 'p1',
    categoryId: 'c1',
    categoryNameEn: 'Banners',
    nameAr: 'أ',
    nameEn: 'A',
    descriptionAr: null,
    descriptionEn: null,
    isFeatured: false,
    isActive: true,
    displayOrder: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    images: [],
    ...overrides,
  };
}

describe('FeaturedProducts', () => {
  let fixture: ComponentFixture<FeaturedProducts>;
  let httpMock: HttpTestingController;

  async function setup(products: ProductAdmin[]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [FeaturedProducts],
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
    fixture = TestBed.createComponent(FeaturedProducts);
    fixture.detectChanges();
    flushTranslations(httpMock);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`).flush(products);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => httpMock.verify());

  it('only shows active products', async () => {
    await setup([makeProduct({ id: 'p1', isActive: true }), makeProduct({ id: 'p2', isActive: false })]);
    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.featured-products__item').length,
    ).toBe(1);
  });

  it('shows an empty state when there are no active products', async () => {
    await setup([makeProduct({ id: 'p1', isActive: false })]);
    expect((fixture.nativeElement as HTMLElement).querySelector('.empty-state')).toBeTruthy();
  });

  it('toggles the featured flag', async () => {
    await setup([makeProduct({ id: 'p1', isFeatured: false })]);

    const checkbox = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    checkbox.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/featured`);
    expect(req.request.body).toEqual({ isFeatured: true });
    req.flush(makeProduct({ id: 'p1', isFeatured: true }));

    await fixture.whenStable();
    expect(fixture.componentInstance.products()[0].isFeatured).toBe(true);
  });
});
