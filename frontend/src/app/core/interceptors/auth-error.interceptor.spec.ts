import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { authErrorInterceptor } from './auth-error.interceptor';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';
import { LoginResponse } from '../models/admin/auth.model';

describe('authErrorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authErrorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => httpMock.verify());

  /** Logs the test AuthService in so it holds a token, matching real pre-401 state. */
  function logIn(): void {
    authService.login('admin', 'secret').subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      accessToken: 'abc.def.ghi',
      tokenType: 'Bearer',
      expiresInSeconds: 1800,
      username: 'admin',
    } satisfies LoginResponse);
  }

  it('logs out and redirects to /admin/login on a 401 from a non-auth endpoint', () => {
    logIn();
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    let errored = false;
    http.get('/api/admin/categories').subscribe({ error: () => (errored = true) });
    httpMock.expectOne('/api/admin/categories').flush('Unauthorized', {
      status: 401,
      statusText: 'Unauthorized',
    });
    // logout() fires a best-effort POST /auth/logout since a token was present — flush it.
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/logout`).flush(null);

    expect(errored).toBe(true);
    expect(authService.isAuthenticated()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/admin/login']);
  });

  it('passes through a non-401 error without logging out', () => {
    let errored = false;
    http.get('/api/admin/categories').subscribe({ error: () => (errored = true) });
    httpMock.expectOne('/api/admin/categories').flush('Server error', {
      status: 500,
      statusText: 'Server Error',
    });

    expect(errored).toBe(true);
  });

  it('does not loop when the logout POST itself returns a real 401 (regression for the unbounded 401 loop)', () => {
    logIn();
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    let errored = false;
    http.get('/api/admin/categories').subscribe({ error: () => (errored = true) });
    httpMock.expectOne('/api/admin/categories').flush('Unauthorized', {
      status: 401,
      statusText: 'Unauthorized',
    });

    // The real backend requires auth for POST /auth/logout. Simulate it replying 401 (as it
    // would once the token is already cleared client-side). This must NOT re-enter the
    // 401 handling — no second logout()/navigate(), and no second /auth/logout request is
    // ever issued (asserted by httpMock.verify() finding no stray pending request below).
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/logout`).flush('Unauthorized', {
      status: 401,
      statusText: 'Unauthorized',
    });

    expect(errored).toBe(true);
    expect(navigateSpy).toHaveBeenCalledTimes(1);
    httpMock.verify();
  });

  it('does not log out or navigate on a 401 from the login endpoint itself', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    let errored = false;
    authService.login('admin', 'wrong').subscribe({ error: () => (errored = true) });
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush('Invalid credentials', {
      status: 401,
      statusText: 'Unauthorized',
    });

    expect(errored).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
    // No token was ever set, so logout() (if it were wrongly invoked) would not even issue
    // a POST — but the real assertion is that it's never invoked at all, per navigateSpy above.
    httpMock.expectNone(`${environment.apiBaseUrl}/auth/logout`);
  });
});
