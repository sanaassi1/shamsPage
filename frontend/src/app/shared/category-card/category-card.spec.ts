import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { CategoryCard } from './category-card';
import { Category } from '../../core/models/category.model';
import { LanguageService } from '../../core/services/language.service';

describe('CategoryCard', () => {
  let fixture: ComponentFixture<CategoryCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoryCard],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
        // Pin the language explicitly: this test asserts the English-named field is
        // selected, which should hold regardless of the app's current default language.
        { provide: LanguageService, useValue: { currentLanguage: () => 'en' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryCard);
  });

  it('renders the category name and links to its detail route', async () => {
    const category: Category = {
      id: 'c1',
      nameAr: 'فئة',
      nameEn: 'Banners',
      descriptionAr: null,
      descriptionEn: null,
      imageUrl: null,
    };
    fixture.componentRef.setInput('category', category);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Banners');
    expect(el.querySelector('a[href="/categories/c1"]')).toBeTruthy();
  });
});
