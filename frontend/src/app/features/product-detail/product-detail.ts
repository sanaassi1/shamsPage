import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, map, of, switchMap } from 'rxjs';

import { ProductDetail as ProductDetailModel } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { LanguageService } from '../../core/services/language.service';
import { LoadingIndicator } from '../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { ImageCarousel } from '../../shared/image-carousel/image-carousel';
import { LocalizedTextPipe } from '../../shared/pipes/localized-text.pipe';

type ProductDetailStatus = 'loading' | 'error' | 'notFound' | 'ready';

type ProductDetailResult =
  | { status: 'notFound' }
  | { status: 'ready'; product: ProductDetailModel }
  | { status: 'error' };

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, TranslatePipe, LoadingIndicator, ErrorState, ImageCarousel, LocalizedTextPipe],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  readonly status = signal<ProductDetailStatus>('loading');
  readonly product = signal<ProductDetailModel | null>(null);

  constructor(
    route: ActivatedRoute,
    destroyRef: DestroyRef,
    private readonly productService: ProductService,
    readonly languageService: LanguageService,
  ) {
    route.paramMap
      .pipe(
        switchMap((params) => {
          const productId = params.get('productId');
          if (!productId) {
            return of<ProductDetailResult>({ status: 'notFound' });
          }
          this.status.set('loading');
          return this.productService.getProduct(productId).pipe(
            map((product) => ({ status: 'ready' as const, product })),
            catchError((err) => of<ProductDetailResult>({ status: err?.status === 404 ? 'notFound' : 'error' })),
          );
        }),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((result) => {
        if (result.status === 'ready') {
          this.product.set(result.product);
        }
        this.status.set(result.status);
      });
  }
}
