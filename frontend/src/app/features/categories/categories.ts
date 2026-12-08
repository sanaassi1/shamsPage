import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';

import { Category } from '../../core/models/category.model';
import { CategoryService } from '../../core/services/category.service';
import { LoadingIndicator } from '../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { EmptyState } from '../../shared/ui/empty-state/empty-state';
import { CategoryCard } from '../../shared/category-card/category-card';

type CategoriesStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-categories',
  imports: [TranslatePipe, LoadingIndicator, ErrorState, EmptyState, CategoryCard],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class Categories {
  readonly status = signal<CategoriesStatus>('loading');
  readonly categories = signal<Category[]>([]);

  constructor(
    private readonly categoryService: CategoryService,
    destroyRef: DestroyRef,
  ) {
    this.categoryService
      .listCategories()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (categories) => {
          this.categories.set(categories);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }
}
