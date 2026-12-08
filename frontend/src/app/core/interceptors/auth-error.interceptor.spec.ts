import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { authErrorInterceptor } from './auth-error.interceptor';
import { AuthService } from '../services/auth.service';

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

  it('logs out and redirects to /admin/login on a 401', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    let errored = false;
    http.get('/api/admin/categories').subscribe({ error: () => (errored = true) });
    httpMock.expectOne('/api/admin/categories').flush('Unauthorized', {
      status: 401,
      statusText: 'Unauthorized',
    });
    // logout() fires a best-effort POST /auth/logout — flush it so verify() stays clean.
    httpMock.match((r) => r.url.includes('/auth/logout')).forEach((r) => r.flush(null));

    expect(errored).toBe(true);
    expect(authService.isAuthenticated()).toBe(false);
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
});
