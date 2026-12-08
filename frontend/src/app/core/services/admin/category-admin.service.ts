import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { CategoryAdmin, CategoryUpsertPayload } from '../../models/admin/category-admin.model';
import { ReorderItem } from '../../models/admin/reorder-item.model';

@Injectable({ providedIn: 'root' })
export class CategoryAdminService {
  constructor(private readonly http: HttpClient) {}

  listAdmin(): Observable<CategoryAdmin[]> {
    return this.http.get<CategoryAdmin[]>(`${environment.apiBaseUrl}/admin/categories`);
  }

  getAdmin(id: string): Observable<CategoryAdmin> {
    return this.http.get<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}`);
  }

  create(payload: CategoryUpsertPayload): Observable<CategoryAdmin> {
    return this.http.post<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories`, payload);
  }

  update(id: string, payload: CategoryUpsertPayload): Observable<CategoryAdmin> {
    return this.http.put<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}`, payload);
  }

  setStatus(id: string, isActive: boolean): Observable<CategoryAdmin> {
    return this.http.patch<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}/status`, {
      isActive,
    });
  }

  reorder(items: ReorderItem[]): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/admin/categories/reorder`, { items });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/admin/categories/${id}`);
  }

  uploadImage(id: string, file: File): Observable<CategoryAdmin> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}/image`, formData);
  }

  deleteImage(id: string): Observable<CategoryAdmin> {
    return this.http.delete<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}/image`);
  }
}
