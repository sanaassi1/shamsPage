import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';

import { Category } from '../../core/models/category.model';
import { ProductSummary } from '../../core/models/product.model';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { LanguageService } from '../../core/services/language.service';
import { LoadingIndicator } from '../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { EmptyState } from '../../shared/ui/empty-state/empty-state';
import { ProductCard } from '../../shared/product-card/product-card';
import { LocalizedTextPipe } from '../../shared/pipes/localized-text.pipe';

type CategoryDetailStatus = 'loading' | 'error' | 'notFound' | 'ready';

type CategoryDetailResult =
  | { status: 'notFound' }
  | { status: 'ready'; category: Category; products: ProductSummary[] }
  | { status: 'error' };

@Component({
  selector: 'app-category-detail',
  imports: [TranslatePipe, LoadingIndicator, ErrorState, EmptyState, ProductCard, LocalizedTextPipe],
  templateUrl: './category-detail.html',
  styleUrl: './category-detail.scss',
})
export class CategoryDetail {
  readonly status = signal<CategoryDetailStatus>('loading');
  readonly category = signal<Category | null>(null);
  readonly products = signal<ProductSummary[]>([]);

  constructor(
    route: ActivatedRoute,
    destroyRef: DestroyRef,
    private readonly categoryService: CategoryService,
    private readonly productService: ProductService,
    readonly languageService: LanguageService,
  ) {
    route.paramMap
      .pipe(
        switchMap((params) => {
          const categoryId = params.get('categoryId');
          if (!categoryId) {
            return of<CategoryDetailResult>({ status: 'notFound' });
          }
          this.status.set('loading');
          return forkJoin([
            this.categoryService.getCategory(categoryId),
            this.productService.listByCategory(categoryId),
          ]).pipe(
            map(([category, products]) => ({ status: 'ready' as const, category, products })),
            catchError((err) => of<CategoryDetailResult>({ status: err?.status === 404 ? 'notFound' : 'error' })),
          );
        }),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((result) => {
        if (result.status === 'ready') {
          this.category.set(result.category);
          this.products.set(result.products);
        }
        this.status.set(result.status);
      });
  }
}
