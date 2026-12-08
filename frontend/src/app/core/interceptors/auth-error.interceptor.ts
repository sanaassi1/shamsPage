import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

// Auth endpoints are excluded from the 401-triggers-logout handling below. Without this:
// - A 401 from a failed login (wrong password) would trigger logout()/navigate on top of
//   the inline error AdminLogin already shows.
// - A 401 from the logout POST itself (issued by logout() below) would re-enter this
//   interceptor and call logout() again, which issues another POST /auth/logout, which can
//   401 again, forever — one network round-trip and one router.navigate() per iteration.
const isAuthEndpoint = (url: string): boolean => url.endsWith('/auth/login') || url.endsWith('/auth/logout');

export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error) => {
      if (error?.status === 401 && !isAuthEndpoint(req.url)) {
        authService.logout();
        router.navigate(['/admin/login']);
      }
      return throwError(() => error);
    }),
  );
};
