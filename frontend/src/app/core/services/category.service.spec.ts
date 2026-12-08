import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { CategoryService } from './category.service';
import { Category } from '../models/category.model';

describe('CategoryService', () => {
  let service: CategoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CategoryService],
    });
    service = TestBed.inject(CategoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetches the category list from /categories', () => {
    const payload: Category[] = [
      { id: '1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, imageUrl: null },
    ];

    let result: Category[] | undefined;
    service.listCategories().subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/categories`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });

  it('fetches a single category by id', () => {
    const payload: Category = {
      id: '1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: null,
      descriptionEn: null,
      imageUrl: null,
    };

    let result: Category | undefined;
    service.getCategory('1').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/categories/1`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });
});
