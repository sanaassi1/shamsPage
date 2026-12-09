import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { ProductImageManager } from './product-image-manager';
import { ProductImageAdmin } from '../../../../core/models/admin/product-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const image1: ProductImageAdmin = {
  id: 'img1',
  imageUrl: 'https://example.com/a.jpg',
  isMain: true,
  displayOrder: 0,
};
const image2: ProductImageAdmin = {
  id: 'img2',
  imageUrl: 'https://example.com/b.jpg',
  isMain: false,
  displayOrder: 1,
};

describe('ProductImageManager', () => {
  let fixture: ComponentFixture<ProductImageManager>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    // vi.fn()'s Mock type includes a construct signature not structurally assignable to
    // HTMLDialogElement's plain-method prototype members under this project's TS/vitest
    // versions — cast through `unknown`, as established in Task 4. Runtime behavior (the
    // spy still intercepts the real call) is unaffected.
    HTMLDialogElement.prototype.showModal = vi.fn() as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn() as unknown as (returnValue?: string) => void;

    await TestBed.configureTestingModule({
      imports: [ProductImageManager],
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

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductImageManager);
    fixture.componentRef.setInput('productId', 'p1');
    fixture.componentRef.setInput('images', [image1, image2]);
    fixture.detectChanges();
    flushTranslations(httpMock);
  });

  afterEach(() => httpMock.verify());

  it('renders a thumbnail per image with a main badge on the main one', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(2);
    expect(el.querySelector('.product-image-manager__main-badge')).toBeTruthy();
  });

  it('uploads selected files and emits the updated image list', async () => {
    let emitted: ProductImageAdmin[] | undefined;
    fixture.componentRef.instance.imagesChanged.subscribe((images) => (emitted = images));

    const files = [new File(['x'], 'c.jpg')];
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: files });
    input.dispatchEvent(new Event('change'));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images`);
    req.flush([
      image1,
      image2,
      { id: 'img3', imageUrl: 'https://example.com/c.jpg', isMain: false, displayOrder: 2 },
    ]);

    await fixture.whenStable();
    expect(emitted?.length).toBe(3);
  });

  it('sets a different image as main', async () => {
    let emitted: ProductImageAdmin[] | undefined;
    fixture.componentRef.instance.imagesChanged.subscribe((images) => (emitted = images));

    const setMainButton = (fixture.nativeElement as HTMLElement)
      .querySelectorAll('.product-image-manager__item')[1]
      .querySelector('button') as HTMLButtonElement;
    setMainButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/img2/main`);
    req.flush([
      { ...image1, isMain: false },
      { ...image2, isMain: true },
    ]);

    await fixture.whenStable();
    expect(emitted?.[1].isMain).toBe(true);
  });

  it('reorders images via the up/down buttons', async () => {
    let emitted: ProductImageAdmin[] | undefined;
    fixture.componentRef.instance.imagesChanged.subscribe((images) => (emitted = images));

    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('.product-image-manager__item');
    const moveDownButton = items[0].querySelectorAll(
      '.product-image-manager__item-actions button',
    )[1] as HTMLButtonElement;
    moveDownButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/reorder`);
    expect(req.request.body).toEqual({
      items: [
        { id: 'img1', displayOrder: 1 },
        { id: 'img2', displayOrder: 0 },
      ],
    });
    req.flush([
      { ...image2, displayOrder: 0 },
      { ...image1, displayOrder: 1 },
    ]);

    await fixture.whenStable();
    expect(emitted?.[0].id).toBe('img2');
  });

  it('deletes an image after confirmation', async () => {
    let emitted: ProductImageAdmin[] | undefined;
    fixture.componentRef.instance.imagesChanged.subscribe((images) => (emitted = images));

    fixture.componentInstance.confirmDelete('img2');
    fixture.componentInstance.deleteConfirmed();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/img2`).flush([image1]);

    await fixture.whenStable();
    expect(emitted?.length).toBe(1);
  });

  it('renders meaningful, position-based alt text on each thumbnail, not an empty string', () => {
    // The shared beforeEach above flushes an empty `{}` translation table, under which
    // ngx-translate's missing-key fallback returns the bare key for every thumbnail
    // regardless of the `position` param -- both thumbnails would get an IDENTICAL alt
    // string even if `{ position: i + 1 }` were deleted from the template. Load a real
    // translation containing the `{{position}}` placeholder directly into the already-
    // running TranslateService so the interpolation actually resolves per index.
    TestBed.inject(TranslateService).setTranslation(
      'en',
      { admin: { products: { imageAlt: 'Product image {{position}}' } } },
      true,
    );
    fixture.detectChanges();

    const images = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.product-image-manager__item img',
    ) as NodeListOf<HTMLImageElement>;

    expect(images[0].alt).not.toBe('');
    expect(images[1].alt).not.toBe('');
    expect(images[0].alt).not.toBe(images[1].alt);
    expect(images[0].alt).toBe('Product image 1');
    expect(images[1].alt).toBe('Product image 2');
  });
});
