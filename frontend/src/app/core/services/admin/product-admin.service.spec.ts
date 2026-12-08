import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { ProductAdminService } from './product-admin.service';
import { ProductAdmin, ProductImageAdmin } from '../../models/admin/product-admin.model';

const sample: ProductAdmin = {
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
};

const sampleImages: ProductImageAdmin[] = [
  { id: 'img1', imageUrl: 'https://example.com/a.jpg', isMain: true, displayOrder: 0 },
];

describe('ProductAdminService', () => {
  let service: ProductAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ProductAdminService],
    });
    service = TestBed.inject(ProductAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists admin products', () => {
    service.listAdmin().subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`);
    expect(req.request.method).toBe('GET');
    req.flush([sample]);
  });

  it('gets a single admin product', () => {
    service.getAdmin('p1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`);
    expect(req.request.method).toBe('GET');
    req.flush(sample);
  });

  it('creates a product', () => {
    service
      .create({ categoryId: 'c1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null })
      .subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: null,
      descriptionEn: null,
    });
    req.flush(sample);
  });

  it('updates a product', () => {
    service
      .update('p1', { categoryId: 'c1', nameAr: 'ب', nameEn: 'B', descriptionAr: null, descriptionEn: null })
      .subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`);
    expect(req.request.method).toBe('PUT');
    req.flush(sample);
  });

  it('sets product status', () => {
    service.setStatus('p1', false).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ isActive: false });
    req.flush(sample);
  });

  it('sets product featured flag', () => {
    service.setFeatured('p1', true).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/featured`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ isFeatured: true });
    req.flush(sample);
  });

  it('reorders products', () => {
    service.reorder([{ id: 'p1', displayOrder: 2 }]).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/reorder`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ items: [{ id: 'p1', displayOrder: 2 }] });
    req.flush(null);
  });

  it('deletes a product', () => {
    service.delete('p1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('uploads multiple product images as multipart form data', () => {
    const files = [new File(['x'], 'a.jpg'), new File(['y'], 'b.jpg')];
    service.uploadImages('p1', files).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images`);
    expect(req.request.method).toBe('POST');
    const formData = req.request.body as FormData;
    expect(formData.getAll('files')).toEqual(files);
    req.flush(sampleImages);
  });

  it('sets the main image', () => {
    service.setMainImage('p1', 'img1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/img1/main`);
    expect(req.request.method).toBe('PATCH');
    req.flush(sampleImages);
  });

  it('reorders images', () => {
    service.reorderImages('p1', [{ id: 'img1', displayOrder: 1 }]).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/reorder`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ items: [{ id: 'img1', displayOrder: 1 }] });
    req.flush(sampleImages);
  });

  it('deletes an image', () => {
    service.deleteImage('p1', 'img1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/img1`);
    expect(req.request.method).toBe('DELETE');
    req.flush([]);
  });
});
