import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ProductAdmin, ProductImageAdmin, ProductUpsertPayload } from '../../models/admin/product-admin.model';
import { ReorderItem } from '../../models/admin/reorder-item.model';

@Injectable({ providedIn: 'root' })
export class ProductAdminService {
  constructor(private readonly http: HttpClient) {}

  listAdmin(): Observable<ProductAdmin[]> {
    return this.http.get<ProductAdmin[]>(`${environment.apiBaseUrl}/admin/products`);
  }

  getAdmin(id: string): Observable<ProductAdmin> {
    return this.http.get<ProductAdmin>(`${environment.apiBaseUrl}/admin/products/${id}`);
  }

  create(payload: ProductUpsertPayload): Observable<ProductAdmin> {
    return this.http.post<ProductAdmin>(`${environment.apiBaseUrl}/admin/products`, payload);
  }

  update(id: string, payload: ProductUpsertPayload): Observable<ProductAdmin> {
    return this.http.put<ProductAdmin>(`${environment.apiBaseUrl}/admin/products/${id}`, payload);
  }

  setStatus(id: string, isActive: boolean): Observable<ProductAdmin> {
    return this.http.patch<ProductAdmin>(`${environment.apiBaseUrl}/admin/products/${id}/status`, { isActive });
  }

  setFeatured(id: string, isFeatured: boolean): Observable<ProductAdmin> {
    return this.http.patch<ProductAdmin>(`${environment.apiBaseUrl}/admin/products/${id}/featured`, {
      isFeatured,
    });
  }

  reorder(items: ReorderItem[]): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/admin/products/reorder`, { items });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/admin/products/${id}`);
  }

  uploadImages(productId: string, files: File[]): Observable<ProductImageAdmin[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    return this.http.post<ProductImageAdmin[]>(
      `${environment.apiBaseUrl}/admin/products/${productId}/images`,
      formData,
    );
  }

  setMainImage(productId: string, imageId: string): Observable<ProductImageAdmin[]> {
    return this.http.patch<ProductImageAdmin[]>(
      `${environment.apiBaseUrl}/admin/products/${productId}/images/${imageId}/main`,
      {},
    );
  }

  reorderImages(productId: string, items: ReorderItem[]): Observable<ProductImageAdmin[]> {
    return this.http.patch<ProductImageAdmin[]>(
      `${environment.apiBaseUrl}/admin/products/${productId}/images/reorder`,
      { items },
    );
  }

  deleteImage(productId: string, imageId: string): Observable<ProductImageAdmin[]> {
    return this.http.delete<ProductImageAdmin[]>(
      `${environment.apiBaseUrl}/admin/products/${productId}/images/${imageId}`,
    );
  }
}
