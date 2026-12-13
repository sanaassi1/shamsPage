import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ChangePasswordForm } from './change-password-form';

const URL = `${environment.apiBaseUrl}/auth/change-password`;

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) =>
    req.flush({
      admin: {
        changePassword: {
          mismatch: 'The new passwords do not match.',
          wrongCurrent: 'Your current password is incorrect.',
          sameAsCurrent: 'Choose a password different from your current one.',
        },
      },
    }),
  );
}

describe('ChangePasswordForm', () => {
  let fixture: ComponentFixture<ChangePasswordForm>;
  let httpMock: HttpTestingController;
  let router: Router;
  let authService: AuthService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChangePasswordForm],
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
    authService = TestBed.inject(AuthService);
    fixture = TestBed.createComponent(ChangePasswordForm);
    fixture.detectChanges();
    flushTranslations(httpMock);
  });

  afterEach(() => httpMock.verify());

  async function render(): Promise<HTMLElement> {
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('blocks submit when confirmation does not match', async () => {
    fixture.componentInstance.form.setValue({
      currentPassword: 'old-password-123',
      newPassword: 'new-password-456',
      confirmPassword: 'different-456',
    });
    fixture.componentInstance.submit();

    httpMock.expectNone(URL);
    expect((await render()).textContent).toContain('The new passwords do not match.');
  });

  it('blocks submit when the new password is shorter than 12', () => {
    fixture.componentInstance.form.setValue({
      currentPassword: 'old-password-123',
      newPassword: 'short',
      confirmPassword: 'short',
    });
    fixture.componentInstance.submit();

    httpMock.expectNone(URL);
  });

  it('on success logs out and navigates to /admin/login with passwordChanged', async () => {
    const logoutSpy = vi.spyOn(authService, 'logout').mockImplementation(() => undefined);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.componentInstance.form.setValue({
      currentPassword: 'old-password-123',
      newPassword: 'new-password-456',
      confirmPassword: 'new-password-456',
    });
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(URL);
    expect(req.request.body).toEqual({ currentPassword: 'old-password-123', newPassword: 'new-password-456' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    expect(logoutSpy).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/admin/login'], { queryParams: { passwordChanged: 1 } });
  });

  it('shows the wrong-current error on 400 with field currentPassword', async () => {
    const logoutSpy = vi.spyOn(authService, 'logout');
    fixture.componentInstance.form.setValue({
      currentPassword: 'not-my-password',
      newPassword: 'new-password-456',
      confirmPassword: 'new-password-456',
    });
    fixture.componentInstance.submit();

    httpMock.expectOne(URL).flush(
      { code: 'VALIDATION_FAILED', fieldErrors: [{ field: 'currentPassword', message: 'x' }] },
      { status: 400, statusText: 'Bad Request' },
    );

    expect((await render()).textContent).toContain('Your current password is incorrect.');
    expect(logoutSpy).not.toHaveBeenCalled();
  });

  it('shows sameAsCurrent on 400 with field newPassword', async () => {
    fixture.componentInstance.form.setValue({
      currentPassword: 'old-password-123',
      newPassword: 'old-password-123',
      confirmPassword: 'old-password-123',
    });
    fixture.componentInstance.submit();

    httpMock.expectOne(URL).flush(
      { code: 'VALIDATION_FAILED', fieldErrors: [{ field: 'newPassword', message: 'x' }] },
      { status: 400, statusText: 'Bad Request' },
    );

    expect((await render()).textContent).toContain('Choose a password different from your current one.');
  });
});
