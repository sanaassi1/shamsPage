import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ProductDetail, ProductSummary } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(private readonly http: HttpClient) {}

  listFeatured(): Observable<ProductSummary[]> {
    return this.http.get<ProductSummary[]>(`${environment.apiBaseUrl}/products/featured`);
  }

  listByCategory(categoryId: string): Observable<ProductSummary[]> {
    return this.http.get<ProductSummary[]>(
      `${environment.apiBaseUrl}/categories/${categoryId}/products`,
    );
  }

  getProduct(id: string): Observable<ProductDetail> {
    return this.http.get<ProductDetail>(`${environment.apiBaseUrl}/products/${id}`);
  }
}
