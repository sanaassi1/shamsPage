import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { ProductForm } from './product-form';
import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';
import { ProductAdmin } from '../../../../core/models/admin/product-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const category: CategoryAdmin = {
  id: 'c1',
  nameAr: 'أ',
  nameEn: 'Banners',
  descriptionAr: null,
  descriptionEn: null,
  imageUrl: null,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const existingProduct: ProductAdmin = {
  id: 'p1',
  categoryId: 'c1',
  categoryNameEn: 'Banners',
  nameAr: 'أ',
  nameEn: 'A',
  descriptionAr: null,
  descriptionEn: 'Desc',
  isFeatured: false,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  images: [],
};

describe('ProductForm', () => {
  let httpMock: HttpTestingController;

  async function setup(productId: string | null): Promise<ComponentFixture<ProductForm>> {
    await TestBed.configureTestingModule({
      imports: [ProductForm],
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
          useValue: { snapshot: { paramMap: convertToParamMap(productId ? { productId } : {}) } },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductForm);
    fixture.detectChanges();
    flushTranslations(httpMock);
    return fixture;
  }

  afterEach(() => httpMock.verify());

  it('loads categories and creates a new product', async () => {
    const fixture = await setup(null);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush([category]);
    await fixture.whenStable();
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.form.setValue({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: '',
    });
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`);
    expect(req.request.body).toEqual({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: null,
      descriptionEn: null,
    });
    req.flush(existingProduct);

    await fixture.whenStable();
    expect(navigateSpy).toHaveBeenCalledWith(['/admin/products', 'p1', 'edit']);
  });

  it('loads an existing product and patches the form', async () => {
    const fixture = await setup('p1');
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush([category]);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`).flush(existingProduct);

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: 'Desc',
    });
  });

  it('shows a not-found message when the product does not exist', async () => {
    const fixture = await setup('missing-id');
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush([category]);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/missing-id`).flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 404,
        code: 'NOT_FOUND',
        message: 'Product not found',
      },
      { status: 404, statusText: 'Not Found' },
    );

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.status()).toBe('notFound');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'admin.products.notFound',
    );
  });

  it('renders backend field-validation errors', async () => {
    const fixture = await setup(null);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush([category]);
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.componentInstance.form.setValue({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: '',
    });
    fixture.componentInstance.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`).flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        fieldErrors: [{ field: 'nameEn', message: 'nameEn must not exceed 200 characters' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'nameEn must not exceed 200 characters',
    );
  });
});
