import { Component, DestroyRef, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductAdmin } from '../../../../core/models/admin/product-admin.model';
import { ProductAdminService } from '../../../../core/services/admin/product-admin.service';
import { LanguageService } from '../../../../core/services/language.service';
import { LoadingIndicator } from '../../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../../shared/ui/error-state/error-state';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';
import { ConfirmDialog } from '../../../../shared/admin/confirm-dialog/confirm-dialog';

type ProductListStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-product-list',
  imports: [
    RouterLink,
    TranslatePipe,
    LoadingIndicator,
    ErrorState,
    EmptyState,
    LocalizedTextPipe,
    ConfirmDialog,
  ],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList {
  readonly status = signal<ProductListStatus>('loading');
  readonly products = signal<ProductAdmin[]>([]);
  readonly actionErrorKey = signal<string | null>(null);
  readonly categoryFilter = signal<string>('all');

  readonly categoryOptions = computed(() => {
    const seen = new Map<string, string>();
    for (const product of this.products()) {
      if (!seen.has(product.categoryId)) {
        seen.set(product.categoryId, product.categoryNameEn);
      }
    }
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  });

  readonly filteredProducts = computed(() => {
    const filter = this.categoryFilter();
    const all = this.products();
    return filter === 'all' ? all : all.filter((p) => p.categoryId === filter);
  });

  private pendingDeleteId: string | null = null;

  constructor(
    private readonly productService: ProductAdminService,
    destroyRef: DestroyRef,
    readonly languageService: LanguageService,
  ) {
    this.productService
      .listAdmin()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (products) => {
          this.products.set(products);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }

  setCategoryFilter(categoryId: string): void {
    this.categoryFilter.set(categoryId);
  }

  toggleStatus(product: ProductAdmin): void {
    this.actionErrorKey.set(null);
    this.productService.setStatus(product.id, !product.isActive).subscribe({
      next: (updated) => this.replaceProduct(updated),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }

  toggleFeatured(product: ProductAdmin): void {
    this.actionErrorKey.set(null);
    this.productService.setFeatured(product.id, !product.isFeatured).subscribe({
      next: (updated) => this.replaceProduct(updated),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }

  moveUp(product: ProductAdmin): void {
    this.swap(product, -1);
  }

  moveDown(product: ProductAdmin): void {
    this.swap(product, 1);
  }

  confirmDelete(id: string): void {
    this.pendingDeleteId = id;
  }

  deleteConfirmed(): void {
    const id = this.pendingDeleteId;
    if (!id) {
      return;
    }
    this.actionErrorKey.set(null);
    this.productService.delete(id).subscribe({
      next: () => this.products.update((list) => list.filter((p) => p.id !== id)),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }

  private swap(product: ProductAdmin, direction: 1 | -1): void {
    const visible = this.filteredProducts();
    const index = visible.findIndex((p) => p.id === product.id);
    const neighborIndex = index + direction;
    if (neighborIndex < 0 || neighborIndex >= visible.length) {
      return;
    }
    const neighbor = visible[neighborIndex];

    this.actionErrorKey.set(null);
    this.productService
      .reorder([
        { id: product.id, displayOrder: neighbor.displayOrder },
        { id: neighbor.id, displayOrder: product.displayOrder },
      ])
      .subscribe({
        next: () => {
          this.products.update((list) =>
            list
              .map((p) => {
                if (p.id === product.id) {
                  return { ...p, displayOrder: neighbor.displayOrder };
                }
                if (p.id === neighbor.id) {
                  return { ...p, displayOrder: product.displayOrder };
                }
                return p;
              })
              .sort((a, b) => a.displayOrder - b.displayOrder),
          );
        },
        error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
      });
  }

  private replaceProduct(updated: ProductAdmin): void {
    this.products.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
  }
}
