import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Category } from '../../core/models/category.model';
import { LanguageService } from '../../core/services/language.service';
import { LocalizedTextPipe } from '../pipes/localized-text.pipe';

@Component({
  selector: 'app-category-card',
  imports: [RouterLink, LocalizedTextPipe],
  templateUrl: './category-card.html',
  styleUrl: './category-card.scss',
})
export class CategoryCard {
  readonly category = input.required<Category>();

  constructor(readonly languageService: LanguageService) {}
}
