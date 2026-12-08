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

  logout(): void {
    // Stateless JWT on the backend — nothing to invalidate server-side. Call it anyway
    // for API completeness/symmetry; never let a failed call block clearing local state.
    this.http.post(`${environment.apiBaseUrl}/auth/logout`, {}).subscribe({ error: () => {} });
    this._token.set(null);
    this._username.set(null);
    this._expiresAt.set(null);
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
