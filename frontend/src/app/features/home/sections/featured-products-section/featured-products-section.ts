import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductSummary } from '../../../../core/models/product.model';
import { ProductCard } from '../../../../shared/product-card/product-card';

@Component({
  selector: 'app-featured-products-section',
  imports: [TranslatePipe, ProductCard],
  templateUrl: './featured-products-section.html',
  styleUrl: './featured-products-section.scss',
})
export class FeaturedProductsSection {
  readonly products = input.required<ProductSummary[]>();
}
