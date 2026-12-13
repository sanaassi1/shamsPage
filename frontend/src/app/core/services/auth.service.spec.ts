import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';

import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { LoginResponse } from '../models/admin/auth.model';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AuthService],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  it('is unauthenticated before any login', () => {
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
  });

  it('becomes authenticated after a successful login and exposes the token/username', () => {
    const payload: LoginResponse = {
      accessToken: 'abc.def.ghi',
      tokenType: 'Bearer',
      expiresInSeconds: 1800,
      username: 'admin',
    };

    let result: LoginResponse | undefined;
    service.login('admin', 'secret').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'admin', password: 'secret' });
    req.flush(payload);

    expect(result).toEqual(payload);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.getToken()).toBe('abc.def.ghi');
    expect(service.username()).toBe('admin');
  });

  it('propagates a login failure without changing auth state', () => {
    let errored = false;
    service.login('admin', 'wrong').subscribe({ error: () => (errored = true) });

    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush('Invalid credentials', {
      status: 401,
      statusText: 'Unauthorized',
    });

    expect(errored).toBe(true);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('becomes unauthenticated once the token has expired', () => {
    vi.useFakeTimers();
    const now = new Date('2026-01-01T00:00:00Z');
    vi.setSystemTime(now);

    service.login('admin', 'secret').subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      accessToken: 'abc.def.ghi',
      tokenType: 'Bearer',
      expiresInSeconds: 1800,
      username: 'admin',
    } satisfies LoginResponse);

    expect(service.isAuthenticated()).toBe(true);

    vi.setSystemTime(new Date(now.getTime() + 1800 * 1000 + 1000));
    expect(service.isAuthenticated()).toBe(false);
  });

  it('clears all state on logout and best-effort notifies the backend', () => {
    service.login('admin', 'secret').subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      accessToken: 'abc.def.ghi',
      tokenType: 'Bearer',
      expiresInSeconds: 1800,
      username: 'admin',
    } satisfies LoginResponse);

    service.logout();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/logout`).flush(null);

    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(service.username()).toBeNull();
  });

  it('does not call the backend when logging out with no token present', () => {
    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    httpMock.expectNone(`${environment.apiBaseUrl}/auth/logout`);
  });

  it('changePassword posts both passwords', () => {
    service.changePassword('a', 'b').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/change-password`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ currentPassword: 'a', newPassword: 'b' });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
