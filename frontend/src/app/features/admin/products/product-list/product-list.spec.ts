import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { ProductList } from './product-list';
import { ProductAdmin } from '../../../../core/models/admin/product-admin.model';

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

describe('ProductList', () => {
  let fixture: ComponentFixture<ProductList>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // vi.fn()'s Mock type includes a construct signature not structurally assignable to
    // HTMLDialogElement's plain-method prototype members under this project's TS/vitest
    // versions — cast through `unknown`, as established in Task 4. Runtime behavior (the
    // spy still intercepts the real call) is unaffected.
    HTMLDialogElement.prototype.showModal = vi.fn() as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn() as unknown as (returnValue?: string) => void;
  });

  async function setup(products: ProductAdmin[]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ProductList],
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
    fixture = TestBed.createComponent(ProductList);
    fixture.detectChanges();
    flushTranslations(httpMock);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`).flush(products);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => httpMock.verify());

  it('renders a row per product', async () => {
    await setup([makeProduct({ id: 'p1' }), makeProduct({ id: 'p2', categoryId: 'c2', categoryNameEn: 'Cards' })]);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr').length).toBe(2);
  });

  it('shows an empty state when there are no products', async () => {
    await setup([]);
    expect((fixture.nativeElement as HTMLElement).querySelector('.empty-state')).toBeTruthy();
  });

  it('filters rows by category', async () => {
    await setup([
      makeProduct({ id: 'p1', categoryId: 'c1', categoryNameEn: 'Banners' }),
      makeProduct({ id: 'p2', categoryId: 'c2', categoryNameEn: 'Cards' }),
    ]);

    fixture.componentInstance.setCategoryFilter('c2');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr').length).toBe(1);
    expect(fixture.componentInstance.filteredProducts()[0].id).toBe('p2');
  });

  it('toggles a product status', async () => {
    await setup([makeProduct({ id: 'p1', isActive: true })]);

    const toggleButton = (fixture.nativeElement as HTMLElement).querySelector(
      'tbody tr td:nth-child(3) button',
    ) as HTMLButtonElement;
    toggleButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/status`);
    expect(req.request.body).toEqual({ isActive: false });
    req.flush(makeProduct({ id: 'p1', isActive: false }));

    await fixture.whenStable();
    expect(fixture.componentInstance.products()[0].isActive).toBe(false);
  });

  it('toggles a product featured flag', async () => {
    await setup([makeProduct({ id: 'p1', isFeatured: false })]);

    const toggleButton = (fixture.nativeElement as HTMLElement).querySelector(
      'tbody tr td:nth-child(4) button',
    ) as HTMLButtonElement;
    toggleButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/featured`);
    expect(req.request.body).toEqual({ isFeatured: true });
    req.flush(makeProduct({ id: 'p1', isFeatured: true }));

    await fixture.whenStable();
    expect(fixture.componentInstance.products()[0].isFeatured).toBe(true);
  });

  it('swaps display order when moving the first row down', async () => {
    await setup([
      makeProduct({ id: 'p1', displayOrder: 0 }),
      makeProduct({ id: 'p2', displayOrder: 1 }),
    ]);

    const actionButtons = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.product-list__actions button',
    );
    (actionButtons[1] as HTMLButtonElement).click(); // row 0's second button = move down

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/reorder`);
    expect(req.request.body).toEqual({
      items: [
        { id: 'p1', displayOrder: 1 },
        { id: 'p2', displayOrder: 0 },
      ],
    });
    req.flush(null);

    await fixture.whenStable();
    expect(fixture.componentInstance.products().map((p) => p.id)).toEqual(['p2', 'p1']);
  });

  it('deletes a product after confirmation', async () => {
    await setup([makeProduct({ id: 'p1' })]);

    fixture.componentInstance.confirmDelete('p1');
    fixture.componentInstance.deleteConfirmed();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`).flush(null);

    await fixture.whenStable();
    expect(fixture.componentInstance.products().length).toBe(0);
  });
});
