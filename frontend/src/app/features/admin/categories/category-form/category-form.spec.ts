import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { CategoryForm } from './category-form';
import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const existing: CategoryAdmin = {
  id: 'c1',
  nameAr: 'أ',
  nameEn: 'A',
  descriptionAr: null,
  descriptionEn: 'Desc',
  imageUrl: null,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CategoryForm', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // vi.fn()'s Mock type includes a construct signature not structurally assignable to
    // HTMLDialogElement's plain-method prototype members under this project's TS/vitest
    // versions — cast through `unknown`, as established in Task 4 of the Phase 4 plan.
    HTMLDialogElement.prototype.showModal = vi.fn() as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn() as unknown as (returnValue?: string) => void;
  });

  async function setup(categoryId: string | null): Promise<ComponentFixture<CategoryForm>> {
    await TestBed.configureTestingModule({
      imports: [CategoryForm],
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
          useValue: { snapshot: { paramMap: convertToParamMap(categoryId ? { categoryId } : {}) } },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(CategoryForm);
    fixture.detectChanges();
    flushTranslations(httpMock);
    return fixture;
  }

  afterEach(() => httpMock.verify());

  it('creates a category and navigates to its edit page', async () => {
    const fixture = await setup(null);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.form.setValue({
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: '',
    });
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null });
    req.flush(existing);

    await fixture.whenStable();
    expect(navigateSpy).toHaveBeenCalledWith(['/admin/categories', 'c1', 'edit']);
  });

  it('loads an existing category and patches the form', async () => {
    const fixture = await setup('c1');

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush(existing);

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: 'Desc',
    });
    expect((fixture.nativeElement as HTMLElement).querySelector('app-image-upload-field')).toBeTruthy();
  });

  it('shows a not-found message when the category does not exist', async () => {
    const fixture = await setup('missing-id');

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/missing-id`).flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 404,
        code: 'NOT_FOUND',
        message: 'Category not found',
      },
      { status: 404, statusText: 'Not Found' },
    );

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.status()).toBe('notFound');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'admin.categories.notFound',
    );
  });

  it('renders backend field-validation errors', async () => {
    const fixture = await setup(null);

    fixture.componentInstance.form.setValue({
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: '',
    });
    fixture.componentInstance.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush(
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

  it('uploads an image for an existing category', async () => {
    const fixture = await setup('c1');
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush(existing);
    await fixture.whenStable();
    fixture.detectChanges();

    const file = new File(['x'], 'photo.jpg');
    fixture.componentInstance.onImageSelected(file);

    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/categories/c1/image`)
      .flush({ ...existing, imageUrl: 'https://example.com/new.jpg' });

    await fixture.whenStable();
    expect(fixture.componentInstance.category()?.imageUrl).toBe('https://example.com/new.jpg');
  });

  it('does not show a remove-image button when the category has no image', async () => {
    const fixture = await setup('c1');
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush(existing);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.category-form__remove-image'),
    ).toBeNull();
  });

  it('removes the category image after confirmation', async () => {
    const fixture = await setup('c1');
    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/categories/c1`)
      .flush({ ...existing, imageUrl: 'https://example.com/photo.jpg' });
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.componentInstance.removeImage();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/categories/c1/image`)
      .flush({ ...existing, imageUrl: null });

    await fixture.whenStable();
    expect(fixture.componentInstance.category()?.imageUrl).toBeNull();
  });

  it('shows an error when removing the image fails', async () => {
    const fixture = await setup('c1');
    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/categories/c1`)
      .flush({ ...existing, imageUrl: 'https://example.com/photo.jpg' });
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.componentInstance.removeImage();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/categories/c1/image`)
      .flush('error', { status: 500, statusText: 'Server Error' });

    await fixture.whenStable();
    expect(fixture.componentInstance.imageErrorKey()).toBe('admin.common.unexpectedError');
  });
});
