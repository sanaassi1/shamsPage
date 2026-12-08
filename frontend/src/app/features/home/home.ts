import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';

import { SiteSettings } from '../../core/models/site-settings.model';
import { ProductSummary } from '../../core/models/product.model';
import { SiteSettingsService } from '../../core/services/site-settings.service';
import { ProductService } from '../../core/services/product.service';
import { LoadingIndicator } from '../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { HeroSection } from './sections/hero-section/hero-section';
import { AboutSection } from './sections/about-section/about-section';
import { FeaturedProductsSection } from './sections/featured-products-section/featured-products-section';
import { WhyChooseUsSection } from './sections/why-choose-us-section/why-choose-us-section';
import { ContactSection } from './sections/contact-section/contact-section';

type HomeStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-home',
  imports: [
    LoadingIndicator,
    ErrorState,
    HeroSection,
    AboutSection,
    FeaturedProductsSection,
    WhyChooseUsSection,
    ContactSection,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  readonly status = signal<HomeStatus>('loading');
  readonly settings = signal<SiteSettings | null>(null);
  readonly featuredProducts = signal<ProductSummary[]>([]);

  constructor(
    private readonly siteSettingsService: SiteSettingsService,
    private readonly productService: ProductService,
    destroyRef: DestroyRef,
  ) {
    forkJoin([this.siteSettingsService.getSettings(), this.productService.listFeatured()])
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: ([settings, products]) => {
          this.settings.set(settings);
          this.featuredProducts.set(products);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }
}
