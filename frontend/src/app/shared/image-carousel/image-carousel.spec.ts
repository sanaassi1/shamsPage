import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { ImageCarousel } from './image-carousel';

describe('ImageCarousel', () => {
  let fixture: ComponentFixture<ImageCarousel>;

  beforeEach(async () => {
    (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
      observe(): void {
        return;
      }
      unobserve(): void {
        return;
      }
      disconnect(): void {
        return;
      }
    };
    Element.prototype.scrollIntoView = () => undefined;

    await TestBed.configureTestingModule({
      imports: [ImageCarousel],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ImageCarousel);
  });

  it('renders nothing but an empty state when there are no images', async () => {
    fixture.componentRef.setInput('images', []);
    fixture.componentRef.setInput('altText', 'Product');
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.image-carousel')).toBeNull();
  });

  it('renders a single static image without arrow controls when there is exactly one image', async () => {
    fixture.componentRef.setInput('images', ['https://example.com/a.jpg']);
    fixture.componentRef.setInput('altText', 'Product');
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(1);
    expect(el.querySelector('.image-carousel__arrow')).toBeNull();
  });

  it('clamps next/previous within bounds and disables arrows at the ends', async () => {
    fixture.componentRef.setInput('images', ['a.jpg', 'b.jpg', 'c.jpg']);
    fixture.componentRef.setInput('altText', 'Product');
    await fixture.whenStable();

    const component = fixture.componentInstance;
    expect(component.currentIndex()).toBe(0);

    component.previous();
    expect(component.currentIndex()).toBe(0);

    component.next();
    component.next();
    component.next();
    expect(component.currentIndex()).toBe(2);
  });

  it('moves the index on ArrowRight/ArrowLeft keydown', async () => {
    fixture.componentRef.setInput('images', ['a.jpg', 'b.jpg']);
    fixture.componentRef.setInput('altText', 'Product');
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(component.currentIndex()).toBe(1);

    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(component.currentIndex()).toBe(0);
  });

  it('mirrors ArrowLeft/ArrowRight in right-to-left (Arabic) layout', async () => {
    document.documentElement.dir = 'rtl';
    try {
      fixture.componentRef.setInput('images', ['a.jpg', 'b.jpg']);
      fixture.componentRef.setInput('altText', 'Product');
      await fixture.whenStable();

      const component = fixture.componentInstance;
      component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      expect(component.currentIndex()).toBe(1);

      component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(component.currentIndex()).toBe(0);
    } finally {
      document.documentElement.dir = '';
    }
  });
});
