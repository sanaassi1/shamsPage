import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { ProductCard } from './product-card';
import { ProductSummary } from '../../core/models/product.model';
import { LanguageService } from '../../core/services/language.service';

describe('ProductCard', () => {
  let fixture: ComponentFixture<ProductCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
        // Pin the language explicitly: these tests assert the English-named field is
        // selected, which should hold regardless of the app's current default language.
        { provide: LanguageService, useValue: { currentLanguage: () => 'en' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductCard);
  });

  it('renders the product name and a view-details link', async () => {
    const product: ProductSummary = {
      id: 'p1',
      nameAr: 'منتج',
      nameEn: 'Widget',
      descriptionAr: null,
      descriptionEn: null,
      mainImageUrl: null,
    };
    fixture.componentRef.setInput('product', product);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Widget');
    expect(el.querySelector('a[href="/products/p1"]')).toBeTruthy();
    expect(el.querySelector('.media-placeholder')).toBeTruthy();
  });

  it('renders an image when mainImageUrl is present', async () => {
    const product: ProductSummary = {
      id: 'p1',
      nameAr: 'منتج',
      nameEn: 'Widget',
      descriptionAr: null,
      descriptionEn: 'A fine widget',
      mainImageUrl: 'https://example.com/w.jpg',
    };
    fixture.componentRef.setInput('product', product);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const img = el.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://example.com/w.jpg');
    expect(el.textContent).toContain('A fine widget');
  });
});
