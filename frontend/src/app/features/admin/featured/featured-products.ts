import { Component, DestroyRef, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductAdmin } from '../../../core/models/admin/product-admin.model';
import { ProductAdminService } from '../../../core/services/admin/product-admin.service';
import { LanguageService } from '../../../core/services/language.service';
import { LoadingIndicator } from '../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { EmptyState } from '../../../shared/ui/empty-state/empty-state';
import { LocalizedTextPipe } from '../../../shared/pipes/localized-text.pipe';

type FeaturedProductsStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-featured-products',
  imports: [TranslatePipe, LoadingIndicator, ErrorState, EmptyState, LocalizedTextPipe],
  templateUrl: './featured-products.html',
  styleUrl: './featured-products.scss',
})
export class FeaturedProducts {
  readonly status = signal<FeaturedProductsStatus>('loading');
  readonly products = signal<ProductAdmin[]>([]);
  readonly actionErrorKey = signal<string | null>(null);

  readonly activeProducts = computed(() => this.products().filter((p) => p.isActive));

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

  toggleFeatured(product: ProductAdmin): void {
    this.actionErrorKey.set(null);
    this.productService.setFeatured(product.id, !product.isFeatured).subscribe({
      next: (updated) =>
        this.products.update((list) => list.map((p) => (p.id === updated.id ? updated : p))),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }
}
