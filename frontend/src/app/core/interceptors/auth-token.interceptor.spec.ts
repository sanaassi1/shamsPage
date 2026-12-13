import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { authTokenInterceptor } from './auth-token.interceptor';
import { AuthService } from '../services/auth.service';
import { LoginResponse } from '../models/admin/auth.model';

describe('authTokenInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authTokenInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => httpMock.verify());

  it('adds no Authorization header when there is no token', () => {
    http.get('/api/admin/categories').subscribe();
    const req = httpMock.expectOne('/api/admin/categories');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('adds the bearer token when one is present', () => {
    authService.login('admin', 'secret').subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      accessToken: 'tok123',
      tokenType: 'Bearer',
      expiresInSeconds: 1800,
      username: 'admin',
    } satisfies LoginResponse);

    http.get(`${environment.apiBaseUrl}/admin/categories`).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok123');
    req.flush([]);
  });

  it('does not attach the token to non-API URLs', () => {
    authService.login('admin', 'secret').subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      accessToken: 'tok123',
      tokenType: 'Bearer',
      expiresInSeconds: 1800,
      username: 'admin',
    } satisfies LoginResponse);

    http.get('https://ik.imagekit.io/x.jpg').subscribe();
    const req = httpMock.expectOne('https://ik.imagekit.io/x.jpg');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(null);
  });
});
