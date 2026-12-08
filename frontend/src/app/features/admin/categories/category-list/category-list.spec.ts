import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { CategoryList } from './category-list';
import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const categoryA: CategoryAdmin = {
  id: 'c1',
  nameAr: 'أ',
  nameEn: 'A',
  descriptionAr: null,
  descriptionEn: null,
  imageUrl: null,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};
const categoryB: CategoryAdmin = {
  id: 'c2',
  nameAr: 'ب',
  nameEn: 'B',
  descriptionAr: null,
  descriptionEn: null,
  imageUrl: null,
  isActive: true,
  displayOrder: 1,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CategoryList', () => {
  let fixture: ComponentFixture<CategoryList>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // vi.fn()'s Mock type includes a construct signature not structurally assignable to
    // HTMLDialogElement's plain-method prototype members under this project's TS/vitest
    // versions — cast through `unknown`, as established in Task 4. Runtime behavior (the
    // spy still intercepts the real call) is unaffected.
    HTMLDialogElement.prototype.showModal = vi.fn() as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn() as unknown as (returnValue?: string) => void;
  });

  async function setup(categories: CategoryAdmin[]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CategoryList],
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
    fixture = TestBed.createComponent(CategoryList);
    fixture.detectChanges();
    flushTranslations(httpMock);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush(categories);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => httpMock.verify());

  it('renders a row per category', async () => {
    await setup([categoryA, categoryB]);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr').length).toBe(2);
  });

  it('shows an empty state when there are no categories', async () => {
    await setup([]);
    expect((fixture.nativeElement as HTMLElement).querySelector('.empty-state')).toBeTruthy();
  });

  it('toggles a category status', async () => {
    await setup([categoryA]);

    const toggleButton = (fixture.nativeElement as HTMLElement).querySelector(
      'tbody tr td:nth-child(2) button',
    ) as HTMLButtonElement;
    toggleButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1/status`);
    expect(req.request.body).toEqual({ isActive: false });
    req.flush({ ...categoryA, isActive: false });

    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.categories()[0].isActive).toBe(false);
  });

  it('swaps display order when moving the first row down', async () => {
    await setup([categoryA, categoryB]);

    const actionButtons = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.category-list__actions button',
    );
    (actionButtons[1] as HTMLButtonElement).click(); // row 0's second button = move down

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/reorder`);
    expect(req.request.body).toEqual({
      items: [
        { id: 'c1', displayOrder: 1 },
        { id: 'c2', displayOrder: 0 },
      ],
    });
    req.flush(null);

    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.categories().map((c) => c.id)).toEqual(['c2', 'c1']);
  });

  it('deletes a category after confirmation', async () => {
    await setup([categoryA]);

    fixture.componentInstance.confirmDelete('c1');
    fixture.componentInstance.deleteConfirmed();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush(null);

    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.categories().length).toBe(0);
  });

  it('shows a conflict message when deleting a category that still has products', async () => {
    await setup([categoryA]);

    fixture.componentInstance.confirmDelete('c1');
    fixture.componentInstance.deleteConfirmed();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush('Conflict', {
      status: 409,
      statusText: 'Conflict',
    });

    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.actionErrorKey()).toBe('admin.categories.deleteConflict');
  });
});
