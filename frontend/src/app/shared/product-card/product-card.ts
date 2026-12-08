import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductSummary } from '../../core/models/product.model';
import { LanguageService } from '../../core/services/language.service';
import { LocalizedTextPipe } from '../pipes/localized-text.pipe';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, TranslatePipe, LocalizedTextPipe],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
})
export class ProductCard {
  readonly product = input.required<ProductSummary>();

  constructor(readonly languageService: LanguageService) {}
}
