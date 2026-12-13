import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../environments/environment';
import { AdminLogin } from './admin-login';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) =>
    req.flush({
      admin: {
        login: {
          invalidCredentials: 'Invalid username or password.',
          passwordChanged: 'Password changed. Please log in with your new password.',
        },
      },
    }),
  );
}

describe('AdminLogin', () => {
  let fixture: ComponentFixture<AdminLogin>;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminLogin],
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

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(AdminLogin);
    fixture.detectChanges();
    flushTranslations(httpMock);
  });

  afterEach(() => httpMock.verify());

  it('shows validation errors when submitted empty', async () => {
    const form = (fixture.nativeElement as HTMLElement).querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.admin-login__field-error').length,
    ).toBe(2);
  });

  it('navigates to /admin on successful login', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.form.setValue({ username: 'admin', password: 'secret' });
    fixture.componentInstance.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      accessToken: 'tok',
      tokenType: 'Bearer',
      expiresInSeconds: 1800,
      username: 'admin',
    });

    await fixture.whenStable();
    expect(navigateSpy).toHaveBeenCalledWith(['/admin']);
  });

  it('shows an error message on invalid credentials', async () => {
    fixture.componentInstance.form.setValue({ username: 'admin', password: 'wrong' });
    fixture.componentInstance.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush('Unauthorized', {
      status: 401,
      statusText: 'Unauthorized',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Invalid username or password.',
    );
  });

  it('shows the password-changed notice when the query param is set', async () => {
    await router.navigate([], { queryParams: { passwordChanged: 1 } });
    const notice = TestBed.createComponent(AdminLogin);
    notice.detectChanges();
    flushTranslations(httpMock);
    await notice.whenStable();
    notice.detectChanges();

    expect((notice.nativeElement as HTMLElement).querySelector('[role="status"]')?.textContent).toContain(
      'Password changed. Please log in with your new password.',
    );
  });
});
