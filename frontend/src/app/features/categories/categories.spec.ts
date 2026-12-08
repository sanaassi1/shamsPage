import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../environments/environment';
import { Categories } from './categories';
import { Category } from '../../core/models/category.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

describe('Categories', () => {
  let fixture: ComponentFixture<Categories>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Categories],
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
  });

  afterEach(() => httpMock.verify());

  it('renders a category card per active category', async () => {
    fixture = TestBed.createComponent(Categories);
    fixture.detectChanges();
    flushTranslations(httpMock);

    const categories: Category[] = [
      { id: 'c1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, imageUrl: null },
      { id: 'c2', nameAr: 'ب', nameEn: 'B', descriptionAr: null, descriptionEn: null, imageUrl: null },
    ];
    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush(categories);

    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-category-card').length,
    ).toBe(2);
  });

  it('shows an empty state when there are no categories', async () => {
    fixture = TestBed.createComponent(Categories);
    fixture.detectChanges();

    httpMock.match((req) => req.url.includes('/i18n/')).forEach((req) =>
      req.flush({ categories: { empty: 'No categories have been added yet.' } }),
    );

    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush([]);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.empty-state')).toBeTruthy();
    expect(el.textContent).toContain('No categories have been added yet.');
  });

  it('shows an error state when the request fails', async () => {
    fixture = TestBed.createComponent(Categories);
    fixture.detectChanges();
    flushTranslations(httpMock);

    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush('fail', {
      status: 500,
      statusText: 'Server Error',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.error-state')).toBeTruthy();
  });
});
