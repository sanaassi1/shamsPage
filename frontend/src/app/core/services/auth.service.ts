import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LoginResponse } from '../models/admin/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _token = signal<string | null>(null);
  private readonly _username = signal<string | null>(null);
  private readonly _expiresAt = signal<number | null>(null);

  readonly username = this._username.asReadonly();

  // Deliberately NOT an Angular `computed()`: computed() only re-evaluates when one of
  // its tracked *signal* dependencies changes value. Date.now() is not a signal, so a
  // computed() version of this check would cache the first result and never flip to
  // false purely because wall-clock time passed — it would stay stuck at whatever it
  // returned on first read. This must be a plain function so every call re-checks the
  // current time against the stored expiry.
  readonly isAuthenticated = (): boolean => {
    const token = this._token();
    const expiresAt = this._expiresAt();
    return token !== null && expiresAt !== null && Date.now() < expiresAt;
  };

  constructor(private readonly http: HttpClient) {}

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiBaseUrl}/auth/login`, { username, password })
      .pipe(tap((response) => this.applySession(response)));
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/auth/change-password`, {
      currentPassword,
      newPassword,
    });
  }

  logout(): void {
    // Clear local state FIRST, before issuing the network call. The backend requires auth
    // for POST /auth/logout, so if this ever fires without a valid token the server replies
    // 401 — if that happened while local state was still intact it could feed straight back
    // into the auth-error interceptor's 401 handling and call logout() again. Clearing state
    // up front means a second entry here finds no token and takes the early return below, so
    // there's no path back to another HTTP call no matter what re-triggers this method.
    const hadToken = this._token() !== null;
    this._token.set(null);
    this._username.set(null);
    this._expiresAt.set(null);

    if (!hadToken) {
      // Nothing to invalidate server-side, and no token to send — skip the call entirely.
      return;
    }

    // Best-effort notification; a failed logout call isn't actionable from the client's
    // perspective since local state is already cleared regardless of the outcome.
    this.http.post(`${environment.apiBaseUrl}/auth/logout`, {}).subscribe({ error: () => undefined });
  }

  getToken(): string | null {
    return this._token();
  }

  private applySession(response: LoginResponse): void {
    this._token.set(response.accessToken);
    this._username.set(response.username);
    this._expiresAt.set(Date.now() + response.expiresInSeconds * 1000);
  }
}
