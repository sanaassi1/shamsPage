import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { ProductService } from './product.service';
import { ProductDetail, ProductSummary } from '../models/product.model';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ProductService],
    });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetches featured products from /products/featured', () => {
    const payload: ProductSummary[] = [
      { id: '1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, mainImageUrl: null },
    ];

    let result: ProductSummary[] | undefined;
    service.listFeatured().subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/products/featured`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });

  it('fetches products for a category from /categories/{id}/products', () => {
    let result: ProductSummary[] | undefined;
    service.listByCategory('cat-1').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1/products`);
    expect(req.request.method).toBe('GET');
    req.flush([]);

    expect(result).toEqual([]);
  });

  it('fetches a single product by id from /products/{id}', () => {
    const payload: ProductDetail = {
      id: '1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: null,
      descriptionEn: null,
      category: { id: 'cat-1', nameAr: 'فئة', nameEn: 'Cat' },
      imageUrls: ['https://example.com/a.jpg'],
    };

    let result: ProductDetail | undefined;
    service.getProduct('1').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/products/1`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });
});
