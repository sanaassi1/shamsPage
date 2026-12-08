import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { ImageUploadField } from './image-upload-field';

describe('ImageUploadField', () => {
  let fixture: ComponentFixture<ImageUploadField>;

  beforeEach(async () => {
    URL.createObjectURL = vi.fn(() => 'blob:mock-url');

    await TestBed.configureTestingModule({
      imports: [ImageUploadField],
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

    fixture = TestBed.createComponent(ImageUploadField);
    await fixture.whenStable();
  });

  it('shows a placeholder when there is no current image', () => {
    expect((fixture.nativeElement as HTMLElement).querySelector('.media-placeholder')).toBeTruthy();
  });

  it('shows the current image when provided', async () => {
    fixture.componentRef.setInput('currentImageUrl', 'https://example.com/a.jpg');
    await fixture.whenStable();
    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://example.com/a.jpg');
  });

  it('emits the selected file and shows a preview', async () => {
    let emitted: File | undefined;
    fixture.componentRef.instance.fileSelected.subscribe((f) => (emitted = f));

    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(emitted).toBe(file);
    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(img?.getAttribute('src')).toBe('blob:mock-url');
  });

  it('disables the file input while uploading', async () => {
    fixture.componentRef.setInput('uploading', true);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });

  it('shows an error message when provided', async () => {
    fixture.componentRef.setInput('errorMessage', 'Upload failed');
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('Upload failed');
  });
});
