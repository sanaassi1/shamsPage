import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { AdminSidebar } from './admin-sidebar';
import { AuthService } from '../../core/services/auth.service';

describe('AdminSidebar', () => {
  let fixture: ComponentFixture<AdminSidebar>;
  let router: Router;
  let logoutSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    logoutSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [AdminSidebar],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
        { provide: AuthService, useValue: { logout: logoutSpy } },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(AdminSidebar);
    await fixture.whenStable();
  });

  it('renders a link to every sidebar section', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('a[href="/admin"]')).toBeTruthy();
    expect(el.querySelector('a[href="/admin/categories"]')).toBeTruthy();
    expect(el.querySelector('a[href="/admin/products"]')).toBeTruthy();
    expect(el.querySelector('a[href="/admin/featured"]')).toBeTruthy();
    expect(el.querySelector('a[href="/admin/settings"]')).toBeTruthy();
  });

  it('toggles the mobile menu open state', async () => {
    const toggle = (fixture.nativeElement as HTMLElement).querySelector(
      '.admin-sidebar__toggle',
    ) as HTMLButtonElement;

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('logs out and navigates to /admin/login', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const logoutButton = (fixture.nativeElement as HTMLElement).querySelector(
      '.admin-sidebar__logout',
    ) as HTMLButtonElement;
    logoutButton.click();

    expect(logoutSpy).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/admin/login']);
  });
});
