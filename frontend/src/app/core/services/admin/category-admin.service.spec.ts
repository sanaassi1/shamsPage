import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { CategoryAdminService } from './category-admin.service';
import { CategoryAdmin } from '../../models/admin/category-admin.model';

const sample: CategoryAdmin = {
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

describe('CategoryAdminService', () => {
  let service: CategoryAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CategoryAdminService],
    });
    service = TestBed.inject(CategoryAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists admin categories', () => {
    let result: CategoryAdmin[] | undefined;
    service.listAdmin().subscribe((r) => (result = r));
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`);
    expect(req.request.method).toBe('GET');
    req.flush([sample]);
    expect(result).toEqual([sample]);
  });

  it('gets a single admin category', () => {
    service.getAdmin('c1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`);
    expect(req.request.method).toBe('GET');
    req.flush(sample);
  });

  it('creates a category', () => {
    service.create({ nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null }).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null });
    req.flush(sample);
  });

  it('updates a category', () => {
    service.update('c1', { nameAr: 'ب', nameEn: 'B', descriptionAr: null, descriptionEn: null }).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`);
    expect(req.request.method).toBe('PUT');
    req.flush(sample);
  });

  it('sets category status', () => {
    service.setStatus('c1', false).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ isActive: false });
    req.flush(sample);
  });

  it('reorders categories', () => {
    service.reorder([{ id: 'c1', displayOrder: 1 }]).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/reorder`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ items: [{ id: 'c1', displayOrder: 1 }] });
    req.flush(null);
  });

  it('deletes a category', () => {
    service.delete('c1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('uploads a category image as multipart form data', () => {
    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    service.uploadImage('c1', file).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1/image`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush(sample);
  });

  it('deletes a category image', () => {
    service.deleteImage('c1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1/image`);
    expect(req.request.method).toBe('DELETE');
    req.flush(sample);
  });
});
