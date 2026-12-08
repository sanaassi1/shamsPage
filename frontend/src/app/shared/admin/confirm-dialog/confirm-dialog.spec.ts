import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<ConfirmDialog>;
  let showModalSpy: ReturnType<typeof vi.fn>;
  let closeSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    showModalSpy = vi.fn();
    closeSpy = vi.fn();
    HTMLDialogElement.prototype.showModal = showModalSpy as unknown as () => void;
    HTMLDialogElement.prototype.close = closeSpy as unknown as (returnValue?: string) => void;

    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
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

    fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('message', 'Delete this item?');
    await fixture.whenStable();
  });

  it('renders the message', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Delete this item?');
  });

  it('opens and closes the native dialog', () => {
    fixture.componentInstance.open();
    expect(showModalSpy).toHaveBeenCalled();

    fixture.componentInstance.close();
    expect(closeSpy).toHaveBeenCalled();
  });

  it('emits confirmed and closes when the confirm button is clicked', () => {
    let confirmedCount = 0;
    fixture.componentRef.instance.confirmed.subscribe(() => confirmedCount++);

    const confirmButton = (fixture.nativeElement as HTMLElement).querySelector(
      '.confirm-dialog__confirm',
    ) as HTMLButtonElement;
    confirmButton.click();

    expect(confirmedCount).toBe(1);
    expect(closeSpy).toHaveBeenCalled();
  });
});
