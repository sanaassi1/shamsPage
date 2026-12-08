import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { FeaturedProductsSection } from './featured-products-section';
import { ProductSummary } from '../../../../core/models/product.model';

describe('FeaturedProductsSection', () => {
  let fixture: ComponentFixture<FeaturedProductsSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FeaturedProductsSection],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FeaturedProductsSection);
  });

  it('renders nothing when there are no featured products', async () => {
    fixture.componentRef.setInput('products', []);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.featured')).toBeNull();
  });

  it('renders a product card per featured product', async () => {
    const products: ProductSummary[] = [
      { id: 'p1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, mainImageUrl: null },
      { id: 'p2', nameAr: 'ب', nameEn: 'B', descriptionAr: null, descriptionEn: null, mainImageUrl: null },
    ];
    fixture.componentRef.setInput('products', products);
    await fixture.whenStable();

    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-product-card').length,
    ).toBe(2);
  });
});
