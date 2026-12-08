# Phase 4 — Admin Angular Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the private admin dashboard for SHAMS Printing: JWT login/logout, route guards, a responsive sidebar layout, a dashboard overview, full category/product CRUD with image management, an "Our Work" featured-products view, and the Website Settings forms — all wired to the already-built, already-tested backend admin APIs.

**Architecture:** Angular 21 standalone components, Signal `input()`/`input.required()` for props, `signal()` for local state, constructor injection, the existing `LocalizedTextPipe`/`LanguageService` conventions from Phase 3. Auth state lives in a signal-based `AuthService` — the JWT is held **only in memory**, never `localStorage` (existing documented design: no refresh token, short-lived access token, re-login after expiry/reload). A functional `authTokenInterceptor` attaches the bearer token to every outgoing request when one is present; a functional `authErrorInterceptor` catches any `401` response, clears auth state, and redirects to login. A functional `authGuard` protects every `/admin/**` route except `/admin/login`. Reactive forms (`@angular/forms`, already a dependency) for every admin form, with validation errors rendered both from Angular's own validators and from the backend's `ApiError.fieldErrors`. No new npm dependencies — reorder uses simple adjacent-item up/down swaps (not drag-and-drop), and the confirm dialog uses the native `<dialog>` element.

**Tech Stack:** Angular 21.2 (standalone, Vitest, `@angular/forms` reactive forms), `@ngx-translate/core` 18.1, RxJS 7.8, Spring Boot 3.3.5 backend (already running, every endpoint this plan consumes already exists and is tested).

**Spec:** `SHAMS_Printing_Project_Spec/PROJECT_SPEC.md` (§6 Admin dashboard), `SHAMS_Printing_Project_Spec/API_SPEC.md` (Authentication, Protected admin endpoints), `SHAMS_Printing_Project_Spec/DESIGN_SYSTEM.md` (Admin sidebar, forms, confirm dialogs), `SHAMS_Printing_Project_Spec/CLAUDE.md`, `SHAMS_Printing_Project_Spec/IMPLEMENTATION_PLAN.md` (Phase 4 section). This plan argues from those specs; conflicts resolve in their favor.

## Global Constraints

- Angular 21 standalone components only — no `NgModule`s, no `.component` suffix in file or class names, matching the Phase 3 scaffold's convention (`category-list.ts`, not `category-list.component.ts`).
- Signal `input()`/`input.required()` for every new component's props; `signal()` for local mutable state; constructor injection for every service and component (never the `inject()` function there) — matches `LanguageService`/`Navbar`/every Phase 3 component. The one necessary exception: Angular's functional route guards (`CanActivateFn`) and functional HTTP interceptors (`HttpInterceptorFn`) are plain functions, not classes, so they have no constructor — `inject()` inside those two specific functions (Task 2) is the idiomatic, only-possible mechanism, not a deviation from this rule.
- No new npm dependencies. `@angular/forms` is already in `frontend/package.json` (reactive forms API: `FormBuilder`, `FormGroup`, `Validators`). No drag-and-drop library, no modal/dialog library (use the native `<dialog>` element), no HTTP-client wrapper beyond `HttpClient`.
- The JWT access token lives **only** in an in-memory signal inside `AuthService` — never `localStorage`, `sessionStorage`, or a cookie. A full page reload always requires re-login; this is the existing, deliberate, already-documented backend/frontend auth design (see root `README.md`'s "Auth design note").
- Every admin HTTP request that needs auth gets its `Authorization: Bearer <token>` header from the `authTokenInterceptor`, registered once in `app.config.ts` — never attach the header manually inside a service.
- A `401` response from any request is handled once, centrally, by `authErrorInterceptor` — individual components/services never need their own 401-handling logic.
- This project has `strictTemplates: true` in `tsconfig.json`. Any nullable value (`string | null` from a model, or a `LocalizedTextPipe` result) bound to a non-nullable DOM property (`[value]`, `[src]`, `[href]`, etc.) needs a non-null assertion (when already guarded) or a `?? ''`/`?? fallback` — the exact pattern established and fixed repeatedly in Phase 3. Apply it consistently in every new template.
- Backend DTO field names are the frontend model field names verbatim (Jackson serializes Java records'/Lombok getters' accessor names as-is) — this plan's models were written by reading the actual backend DTO/controller/entity source, not just `API_SPEC.md`. Exact shapes are given in Task 1.
- Bilingual admin-editable content (category/product names & descriptions, every Website Settings field) is entered by the admin in **both** languages on one **form** — these are plain two-language text inputs side by side (labeled "Arabic" / "English"), not run through `LocalizedTextPipe`. This applies to forms only (category form, product form, site-settings form, Why-Choose-Us items). Every **list/table view** (dashboard's recent/featured lists, the category list, the product list, the Our Work page) instead shows a single language per row via the existing `LocalizedTextPipe` + `LanguageService.currentLanguage()`, matching the admin's current UI language — showing both languages in every row of a table is cluttered and unnecessary; showing both is only useful while actively editing one record.
- The admin dashboard's own UI chrome (sidebar labels, button text, form labels, confirm-dialog text, validation messages) is translated via the existing `TranslatePipe`/`LanguageService` mechanism, under a new top-level `"admin"` i18n namespace — the admin UI itself is bilingual (an Arabic-speaking admin should see Arabic labels), even though the *data being edited* is entered in both languages regardless of UI language.
- Every new service/guard/interceptor/pipe/component ships a `.spec.ts`, reusing the established TestBed provider pattern from Phase 3 (`provideHttpClient()`, `provideHttpClientTesting()`, `provideRouter([])`, `provideTranslateService(...)` wherever `TranslateService`/`LanguageService` is in the DI chain — including transitively, e.g. any component that imports a shared piece that itself needs `LanguageService`). Any spec combining `httpMock.verify()` with a component that renders translated text needs the `flushTranslations()` helper pattern established in Phase 3 (flush the real `/i18n/` request before `verify()` runs) — reuse it verbatim.
- Destructive actions (delete category, delete product, delete a product image) always go through the shared `ConfirmDialog` component (Task 4) — never a bare click-triggers-delete button, and never the browser's native `confirm()`.
- No category/product/content is ever hardcoded as a hidden default — every list starts empty and is populated only by what the admin creates. No fabricated placeholder categories/products anywhere in this plan.
- After every task: `npm run build` and `npx ng test` (run from `frontend/`) must both pass before moving to the next task.
- The real backend DTO shapes and endpoints this plan's models/services mirror (verified by reading the actual Java source):
  - `POST /api/auth/login` → request `{ username, password }` → response `{ accessToken, tokenType, expiresInSeconds, username }` (`LoginResponse.java`). `GET /api/auth/me` → `{ username, authenticated }` (requires auth). `POST /api/auth/logout` → `204 No Content`, stateless (nothing to invalidate server-side).
  - Every error response (400/401/403/404/409/413/415/500) has the shape `{ timestamp, status, code, message, fieldErrors: [{ field, message }] }` (`ApiError.java`/`ApiFieldError.java`). Validation failures (`400 VALIDATION_FAILED`) populate `fieldErrors`; everything else leaves it `[]`.
  - `GET/POST/PUT /api/admin/categories[/{id}]`, `PATCH /api/admin/categories/{id}/status` (body `{ isActive }`), `PATCH /api/admin/categories/reorder` (body `{ items: [{ id, displayOrder }] }`, returns `204`), `DELETE /api/admin/categories/{id}` (`409 CONFLICT` if products are still assigned to it), `POST/DELETE /api/admin/categories/{id}/image` (multipart field name `file`). `CategoryAdminDto` → `{ id, nameAr, nameEn, descriptionAr, descriptionEn, imageUrl, isActive, displayOrder, createdAt, updatedAt }`. Upsert body → `{ nameAr, nameEn, descriptionAr, descriptionEn }` (name fields required, max 200 chars; descriptions optional).
  - `GET/POST/PUT /api/admin/products[/{id}]`, `PATCH /api/admin/products/{id}/status` (body `{ isActive }`), `PATCH /api/admin/products/{id}/featured` (body `{ isFeatured }`), `PATCH /api/admin/products/reorder` (same shape as categories), `DELETE /api/admin/products/{id}`. `ProductAdminDto` → `{ id, categoryId, categoryNameEn, nameAr, nameEn, descriptionAr, descriptionEn, isFeatured, isActive, displayOrder, createdAt, updatedAt, images: ProductImageDto[] }`. Upsert body → `{ categoryId, nameAr, nameEn, descriptionAr, descriptionEn }` — note `isActive`/`isFeatured` are **never** part of the upsert body, they're only ever changed via the dedicated `/status`/`/featured` PATCH endpoints.
  - `POST /api/admin/products/{productId}/images` (multipart field name `files`, accepts multiple files in one request, returns the full updated `ProductImageDto[]`), `PATCH /api/admin/products/{productId}/images/{imageId}/main` (no body, returns `ProductImageDto[]`), `PATCH /api/admin/products/{productId}/images/reorder` (same `{items}` shape, returns `ProductImageDto[]`), `DELETE /api/admin/products/{productId}/images/{imageId}` (returns the remaining `ProductImageDto[]`). `ProductImageDto` → `{ id, imageUrl, isMain, displayOrder }`.
  - `GET/PUT /api/admin/site-settings`, `POST /api/admin/site-settings/hero-image`, `POST /api/admin/site-settings/about-image` (multipart field name `file`). `SiteSettingsAdminDto` → every field from the public `SiteSettingsPublicDto` (see Phase 3's plan) plus `updatedAt`; every text/contact field is nullable except `whyChooseUsItems` (always exactly 4 items, non-null `titleAr`/`titleEn`/`iconKey`, nullable descriptions). Update body (`SiteSettingsUpdateRequest`) omits the three image-URL fields (images are managed by their own upload endpoints) and validates: `phone`/`whatsappNumber` against `^[+0-9 ()-]{6,20}$`, `instagramUrl`/`facebookUrl`/`googleMapsUrl` against `^https?://.+$`, `whyChooseUsItems` must be exactly 4 entries, each with a non-blank `titleAr`/`titleEn` (max 200 chars) and a valid `iconKey` (`QUALITY`|`VARIETY`|`DETAIL`|`SPEED`).
  - `GET /api/admin/dashboard/summary` → `{ totalCategories, totalProducts, recentProducts: ProductAdminDto[], featuredProducts: ProductAdminDto[] }` (top 5 most recently created; currently-featured-and-active products).
  - Every `/api/admin/**` endpoint requires `Authorization: Bearer <token>`; every public `GET /api/categories/**`, `GET /api/products/**`, `GET /api/site-settings` and `POST /api/auth/login` do not (see `SecurityConfig.java`). A missing/invalid/expired token on a protected endpoint returns `401` with `code: "UNAUTHORIZED"`.

---

### Task 1: Admin domain models and the shared API-error model

**Files:**
- Create: `frontend/src/app/core/models/api-error.model.ts`
- Create: `frontend/src/app/core/models/admin/auth.model.ts`
- Create: `frontend/src/app/core/models/admin/reorder-item.model.ts`
- Create: `frontend/src/app/core/models/admin/category-admin.model.ts`
- Create: `frontend/src/app/core/models/admin/product-admin.model.ts`
- Create: `frontend/src/app/core/models/admin/site-settings-admin.model.ts`
- Create: `frontend/src/app/core/models/admin/dashboard-summary.model.ts`

**Interfaces:**
- Produces: `ApiError`, `ApiFieldError`, `LoginResponse`, `MeResponse`, `ReorderItem`, `CategoryAdmin`, `CategoryUpsertPayload`, `ProductImageAdmin`, `ProductAdmin`, `ProductUpsertPayload`, `WhyChooseUsIconKey`, `WhyChooseUsItemAdmin`, `WhyChooseUsItemUpdatePayload`, `SiteSettingsAdmin`, `SiteSettingsUpdatePayload`, `DashboardSummary` — every later task's service/component consumes these exact names and shapes. No behavior in this task, just types.

- [ ] **Step 1: Write the shared API-error model**

`frontend/src/app/core/models/api-error.model.ts`:
```typescript
export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  fieldErrors: ApiFieldError[];
}
```

- [ ] **Step 2: Write the auth models**

`frontend/src/app/core/models/admin/auth.model.ts`:
```typescript
export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  username: string;
}

export interface MeResponse {
  username: string;
  authenticated: boolean;
}
```

- [ ] **Step 3: Write the shared reorder model**

`frontend/src/app/core/models/admin/reorder-item.model.ts`:
```typescript
export interface ReorderItem {
  id: string;
  displayOrder: number;
}
```

- [ ] **Step 4: Write the category admin models**

`frontend/src/app/core/models/admin/category-admin.model.ts`:
```typescript
export interface CategoryAdmin {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  imageUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryUpsertPayload {
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
}
```

- [ ] **Step 5: Write the product admin models**

`frontend/src/app/core/models/admin/product-admin.model.ts`:
```typescript
export interface ProductImageAdmin {
  id: string;
  imageUrl: string;
  isMain: boolean;
  displayOrder: number;
}

export interface ProductAdmin {
  id: string;
  categoryId: string;
  categoryNameEn: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  images: ProductImageAdmin[];
}

export interface ProductUpsertPayload {
  categoryId: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
}
```

- [ ] **Step 6: Write the site-settings admin models**

`frontend/src/app/core/models/admin/site-settings-admin.model.ts`:
```typescript
export type WhyChooseUsIconKey = 'QUALITY' | 'VARIETY' | 'DETAIL' | 'SPEED';

export interface WhyChooseUsItemAdmin {
  id: string;
  iconKey: WhyChooseUsIconKey;
  titleAr: string;
  titleEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  displayOrder: number;
}

export interface SiteSettingsAdmin {
  heroHeadlineAr: string | null;
  heroHeadlineEn: string | null;
  heroSubtitleAr: string | null;
  heroSubtitleEn: string | null;
  heroCtaAr: string | null;
  heroCtaEn: string | null;
  heroImageUrl: string | null;
  aboutTextAr: string | null;
  aboutTextEn: string | null;
  aboutImageUrl: string | null;
  whyTitleAr: string | null;
  whyTitleEn: string | null;
  whyChooseUsItems: WhyChooseUsItemAdmin[];
  footerTextAr: string | null;
  footerTextEn: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  addressAr: string | null;
  addressEn: string | null;
  googleMapsUrl: string | null;
  updatedAt: string;
}

export interface WhyChooseUsItemUpdatePayload {
  id: string;
  iconKey: WhyChooseUsIconKey;
  titleAr: string;
  titleEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  displayOrder: number;
}

export interface SiteSettingsUpdatePayload {
  heroHeadlineAr: string | null;
  heroHeadlineEn: string | null;
  heroSubtitleAr: string | null;
  heroSubtitleEn: string | null;
  heroCtaAr: string | null;
  heroCtaEn: string | null;
  aboutTextAr: string | null;
  aboutTextEn: string | null;
  whyTitleAr: string | null;
  whyTitleEn: string | null;
  whyChooseUsItems: WhyChooseUsItemUpdatePayload[];
  footerTextAr: string | null;
  footerTextEn: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  addressAr: string | null;
  addressEn: string | null;
  googleMapsUrl: string | null;
}
```

- [ ] **Step 7: Write the dashboard summary model**

`frontend/src/app/core/models/admin/dashboard-summary.model.ts`:
```typescript
import { ProductAdmin } from './product-admin.model';

export interface DashboardSummary {
  totalCategories: number;
  totalProducts: number;
  recentProducts: ProductAdmin[];
  featuredProducts: ProductAdmin[];
}
```

- [ ] **Step 8: Verify it compiles**

Run: `npm run build` (from `frontend/`)
Expected: succeeds — these are pure type files with no runtime code, so there is nothing to unit test in this task and no new `.spec.ts` file. (Every subsequent task that imports these models exercises them via its own tests.)

- [ ] **Step 9: Commit**

```bash
git add frontend/src/app/core/models
git commit -m "feat(frontend): add admin domain models and shared API-error model"
```

---

### Task 2: AuthService, auth guard, and HTTP interceptors

**Files:**
- Create: `frontend/src/app/core/services/auth.service.ts`
- Create: `frontend/src/app/core/services/auth.service.spec.ts`
- Create: `frontend/src/app/core/guards/auth.guard.ts`
- Create: `frontend/src/app/core/guards/auth.guard.spec.ts`
- Create: `frontend/src/app/core/interceptors/auth-token.interceptor.ts`
- Create: `frontend/src/app/core/interceptors/auth-token.interceptor.spec.ts`
- Create: `frontend/src/app/core/interceptors/auth-error.interceptor.ts`
- Create: `frontend/src/app/core/interceptors/auth-error.interceptor.spec.ts`
- Modify: `frontend/src/app/app.config.ts`

**Interfaces:**
- Consumes: `LoginResponse` (Task 1).
- Produces: `AuthService` (`login(username, password): Observable<LoginResponse>`, `logout(): void`, `getToken(): string | null`, `username: Signal<string | null>`, `isAuthenticated: Signal<boolean>`), `authGuard` (`CanActivateFn`), `authTokenInterceptor`/`authErrorInterceptor` (`HttpInterceptorFn`) — every later admin task consumes `AuthService`/`authGuard`.

- [ ] **Step 1: Write AuthService**

`frontend/src/app/core/services/auth.service.ts`:
```typescript
import { Injectable, computed, signal } from '@angular/core';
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

  readonly isAuthenticated = computed(() => {
    const token = this._token();
    const expiresAt = this._expiresAt();
    return token !== null && expiresAt !== null && Date.now() < expiresAt;
  });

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
```

- [ ] **Step 2: Write the AuthService test**

`frontend/src/app/core/services/auth.service.spec.ts`:
```typescript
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
});
```

- [ ] **Step 3: Write the auth guard**

`frontend/src/app/core/guards/auth.guard.ts`:
```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/admin/login']);
};
```

- [ ] **Step 4: Write the auth guard test**

`frontend/src/app/core/guards/auth.guard.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('authGuard', () => {
  it('allows navigation when authenticated', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { isAuthenticated: () => true } }],
    });

    const result = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(result).toBe(true);
  });

  it('redirects to /admin/login when not authenticated', () => {
    let createdTree: unknown;
    const routerStub = {
      createUrlTree: (commands: string[]) => {
        createdTree = commands;
        return 'URL_TREE' as unknown;
      },
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated: () => false } },
        { provide: Router, useValue: routerStub },
      ],
    });

    const result = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(result).toBe('URL_TREE');
    expect(createdTree).toEqual(['/admin/login']);
  });
});
```

- [ ] **Step 5: Write the auth-token interceptor**

`frontend/src/app/core/interceptors/auth-token.interceptor.ts`:
```typescript
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';

import { AuthService } from '../services/auth.service';

export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  if (!token) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
```

- [ ] **Step 6: Write the auth-token interceptor test**

`frontend/src/app/core/interceptors/auth-token.interceptor.spec.ts`:
```typescript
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

    http.get('/api/admin/categories').subscribe();
    const req = httpMock.expectOne('/api/admin/categories');
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok123');
    req.flush([]);
  });
});
```

- [ ] **Step 7: Write the auth-error interceptor**

`frontend/src/app/core/interceptors/auth-error.interceptor.ts`:
```typescript
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error) => {
      if (error?.status === 401) {
        authService.logout();
        router.navigate(['/admin/login']);
      }
      return throwError(() => error);
    }),
  );
};
```

- [ ] **Step 8: Write the auth-error interceptor test**

`frontend/src/app/core/interceptors/auth-error.interceptor.spec.ts`:
```typescript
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
```

- [ ] **Step 9: Register both interceptors**

`frontend/src/app/app.config.ts`:
```typescript
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { routes } from './app.routes';
import { authTokenInterceptor } from './core/interceptors/auth-token.interceptor';
import { authErrorInterceptor } from './core/interceptors/auth-error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
    ),
    provideHttpClient(withInterceptors([authTokenInterceptor, authErrorInterceptor])),
    provideTranslateService({
      loader: provideTranslateHttpLoader({
        prefix: '/i18n/',
        suffix: '.json',
      }),
      fallbackLang: 'en',
      lang: 'en',
    }),
  ],
};
```

- [ ] **Step 10: Run the tests**

Run: `npx ng test` (from `frontend/`)
Expected: all previous tests (49) pass plus 11 new ones (5 AuthService + 2 guard + 2 token-interceptor + 2 error-interceptor).

- [ ] **Step 11: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 12: Commit**

```bash
git add frontend/src/app/core/services/auth.service.ts frontend/src/app/core/services/auth.service.spec.ts frontend/src/app/core/guards frontend/src/app/core/interceptors frontend/src/app/app.config.ts
git commit -m "feat(frontend): add AuthService, auth guard, and auth HTTP interceptors"
```

---

### Task 3: Admin HTTP services (category, product, site-settings, dashboard)

**Files:**
- Create: `frontend/src/app/core/services/admin/category-admin.service.ts`
- Create: `frontend/src/app/core/services/admin/category-admin.service.spec.ts`
- Create: `frontend/src/app/core/services/admin/product-admin.service.ts`
- Create: `frontend/src/app/core/services/admin/product-admin.service.spec.ts`
- Create: `frontend/src/app/core/services/admin/site-settings-admin.service.ts`
- Create: `frontend/src/app/core/services/admin/site-settings-admin.service.spec.ts`
- Create: `frontend/src/app/core/services/admin/dashboard.service.ts`
- Create: `frontend/src/app/core/services/admin/dashboard.service.spec.ts`

**Interfaces:**
- Consumes: every model from Task 1. The `authTokenInterceptor` (Task 2) attaches the bearer token automatically — these services never touch headers themselves.
- Produces: `CategoryAdminService`, `ProductAdminService`, `SiteSettingsAdminService`, `DashboardService` with the exact method names below — every later feature task consumes these verbatim.

- [ ] **Step 1: Write CategoryAdminService**

`frontend/src/app/core/services/admin/category-admin.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { CategoryAdmin, CategoryUpsertPayload } from '../../models/admin/category-admin.model';
import { ReorderItem } from '../../models/admin/reorder-item.model';

@Injectable({ providedIn: 'root' })
export class CategoryAdminService {
  constructor(private readonly http: HttpClient) {}

  listAdmin(): Observable<CategoryAdmin[]> {
    return this.http.get<CategoryAdmin[]>(`${environment.apiBaseUrl}/admin/categories`);
  }

  getAdmin(id: string): Observable<CategoryAdmin> {
    return this.http.get<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}`);
  }

  create(payload: CategoryUpsertPayload): Observable<CategoryAdmin> {
    return this.http.post<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories`, payload);
  }

  update(id: string, payload: CategoryUpsertPayload): Observable<CategoryAdmin> {
    return this.http.put<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}`, payload);
  }

  setStatus(id: string, isActive: boolean): Observable<CategoryAdmin> {
    return this.http.patch<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}/status`, {
      isActive,
    });
  }

  reorder(items: ReorderItem[]): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/admin/categories/reorder`, { items });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/admin/categories/${id}`);
  }

  uploadImage(id: string, file: File): Observable<CategoryAdmin> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}/image`, formData);
  }

  deleteImage(id: string): Observable<CategoryAdmin> {
    return this.http.delete<CategoryAdmin>(`${environment.apiBaseUrl}/admin/categories/${id}/image`);
  }
}
```

- [ ] **Step 2: Write the CategoryAdminService test**

`frontend/src/app/core/services/admin/category-admin.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { CategoryAdminService } from './category-admin.service';
import { CategoryAdmin } from '../../models/admin/category-admin.model';

const sample: CategoryAdmin = {
  id: 'c1',
  nameAr: 'أ',
  nameEn: 'A',
  descriptionAr: null,
  descriptionEn: null,
  imageUrl: null,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CategoryAdminService', () => {
  let service: CategoryAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CategoryAdminService],
    });
    service = TestBed.inject(CategoryAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists admin categories', () => {
    let result: CategoryAdmin[] | undefined;
    service.listAdmin().subscribe((r) => (result = r));
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`);
    expect(req.request.method).toBe('GET');
    req.flush([sample]);
    expect(result).toEqual([sample]);
  });

  it('gets a single admin category', () => {
    service.getAdmin('c1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`);
    expect(req.request.method).toBe('GET');
    req.flush(sample);
  });

  it('creates a category', () => {
    service.create({ nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null }).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null });
    req.flush(sample);
  });

  it('updates a category', () => {
    service.update('c1', { nameAr: 'ب', nameEn: 'B', descriptionAr: null, descriptionEn: null }).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`);
    expect(req.request.method).toBe('PUT');
    req.flush(sample);
  });

  it('sets category status', () => {
    service.setStatus('c1', false).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ isActive: false });
    req.flush(sample);
  });

  it('reorders categories', () => {
    service.reorder([{ id: 'c1', displayOrder: 1 }]).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/reorder`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ items: [{ id: 'c1', displayOrder: 1 }] });
    req.flush(null);
  });

  it('deletes a category', () => {
    service.delete('c1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('uploads a category image as multipart form data', () => {
    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    service.uploadImage('c1', file).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1/image`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush(sample);
  });

  it('deletes a category image', () => {
    service.deleteImage('c1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1/image`);
    expect(req.request.method).toBe('DELETE');
    req.flush(sample);
  });
});
```

- [ ] **Step 3: Write ProductAdminService**

`frontend/src/app/core/services/admin/product-admin.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ProductAdmin, ProductImageAdmin, ProductUpsertPayload } from '../../models/admin/product-admin.model';
import { ReorderItem } from '../../models/admin/reorder-item.model';

@Injectable({ providedIn: 'root' })
export class ProductAdminService {
  constructor(private readonly http: HttpClient) {}

  listAdmin(): Observable<ProductAdmin[]> {
    return this.http.get<ProductAdmin[]>(`${environment.apiBaseUrl}/admin/products`);
  }

  getAdmin(id: string): Observable<ProductAdmin> {
    return this.http.get<ProductAdmin>(`${environment.apiBaseUrl}/admin/products/${id}`);
  }

  create(payload: ProductUpsertPayload): Observable<ProductAdmin> {
    return this.http.post<ProductAdmin>(`${environment.apiBaseUrl}/admin/products`, payload);
  }

  update(id: string, payload: ProductUpsertPayload): Observable<ProductAdmin> {
    return this.http.put<ProductAdmin>(`${environment.apiBaseUrl}/admin/products/${id}`, payload);
  }

  setStatus(id: string, isActive: boolean): Observable<ProductAdmin> {
    return this.http.patch<ProductAdmin>(`${environment.apiBaseUrl}/admin/products/${id}/status`, { isActive });
  }

  setFeatured(id: string, isFeatured: boolean): Observable<ProductAdmin> {
    return this.http.patch<ProductAdmin>(`${environment.apiBaseUrl}/admin/products/${id}/featured`, {
      isFeatured,
    });
  }

  reorder(items: ReorderItem[]): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/admin/products/reorder`, { items });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/admin/products/${id}`);
  }

  uploadImages(productId: string, files: File[]): Observable<ProductImageAdmin[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    return this.http.post<ProductImageAdmin[]>(
      `${environment.apiBaseUrl}/admin/products/${productId}/images`,
      formData,
    );
  }

  setMainImage(productId: string, imageId: string): Observable<ProductImageAdmin[]> {
    return this.http.patch<ProductImageAdmin[]>(
      `${environment.apiBaseUrl}/admin/products/${productId}/images/${imageId}/main`,
      {},
    );
  }

  reorderImages(productId: string, items: ReorderItem[]): Observable<ProductImageAdmin[]> {
    return this.http.patch<ProductImageAdmin[]>(
      `${environment.apiBaseUrl}/admin/products/${productId}/images/reorder`,
      { items },
    );
  }

  deleteImage(productId: string, imageId: string): Observable<ProductImageAdmin[]> {
    return this.http.delete<ProductImageAdmin[]>(
      `${environment.apiBaseUrl}/admin/products/${productId}/images/${imageId}`,
    );
  }
}
```

- [ ] **Step 4: Write the ProductAdminService test**

`frontend/src/app/core/services/admin/product-admin.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { ProductAdminService } from './product-admin.service';
import { ProductAdmin, ProductImageAdmin } from '../../models/admin/product-admin.model';

const sample: ProductAdmin = {
  id: 'p1',
  categoryId: 'c1',
  categoryNameEn: 'Banners',
  nameAr: 'أ',
  nameEn: 'A',
  descriptionAr: null,
  descriptionEn: null,
  isFeatured: false,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  images: [],
};

const sampleImages: ProductImageAdmin[] = [
  { id: 'img1', imageUrl: 'https://example.com/a.jpg', isMain: true, displayOrder: 0 },
];

describe('ProductAdminService', () => {
  let service: ProductAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ProductAdminService],
    });
    service = TestBed.inject(ProductAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists admin products', () => {
    service.listAdmin().subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`);
    expect(req.request.method).toBe('GET');
    req.flush([sample]);
  });

  it('gets a single admin product', () => {
    service.getAdmin('p1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`);
    expect(req.request.method).toBe('GET');
    req.flush(sample);
  });

  it('creates a product', () => {
    service
      .create({ categoryId: 'c1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null })
      .subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: null,
      descriptionEn: null,
    });
    req.flush(sample);
  });

  it('updates a product', () => {
    service
      .update('p1', { categoryId: 'c1', nameAr: 'ب', nameEn: 'B', descriptionAr: null, descriptionEn: null })
      .subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`);
    expect(req.request.method).toBe('PUT');
    req.flush(sample);
  });

  it('sets product status', () => {
    service.setStatus('p1', false).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ isActive: false });
    req.flush(sample);
  });

  it('sets product featured flag', () => {
    service.setFeatured('p1', true).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/featured`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ isFeatured: true });
    req.flush(sample);
  });

  it('reorders products', () => {
    service.reorder([{ id: 'p1', displayOrder: 2 }]).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/reorder`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ items: [{ id: 'p1', displayOrder: 2 }] });
    req.flush(null);
  });

  it('deletes a product', () => {
    service.delete('p1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('uploads multiple product images as multipart form data', () => {
    const files = [new File(['x'], 'a.jpg'), new File(['y'], 'b.jpg')];
    service.uploadImages('p1', files).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images`);
    expect(req.request.method).toBe('POST');
    const formData = req.request.body as FormData;
    expect(formData.getAll('files')).toEqual(files);
    req.flush(sampleImages);
  });

  it('sets the main image', () => {
    service.setMainImage('p1', 'img1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/img1/main`);
    expect(req.request.method).toBe('PATCH');
    req.flush(sampleImages);
  });

  it('reorders images', () => {
    service.reorderImages('p1', [{ id: 'img1', displayOrder: 1 }]).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/reorder`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ items: [{ id: 'img1', displayOrder: 1 }] });
    req.flush(sampleImages);
  });

  it('deletes an image', () => {
    service.deleteImage('p1', 'img1').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/img1`);
    expect(req.request.method).toBe('DELETE');
    req.flush([]);
  });
});
```

- [ ] **Step 5: Write SiteSettingsAdminService**

`frontend/src/app/core/services/admin/site-settings-admin.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { SiteSettingsAdmin, SiteSettingsUpdatePayload } from '../../models/admin/site-settings-admin.model';

@Injectable({ providedIn: 'root' })
export class SiteSettingsAdminService {
  constructor(private readonly http: HttpClient) {}

  getAdmin(): Observable<SiteSettingsAdmin> {
    return this.http.get<SiteSettingsAdmin>(`${environment.apiBaseUrl}/admin/site-settings`);
  }

  update(payload: SiteSettingsUpdatePayload): Observable<SiteSettingsAdmin> {
    return this.http.put<SiteSettingsAdmin>(`${environment.apiBaseUrl}/admin/site-settings`, payload);
  }

  uploadHeroImage(file: File): Observable<SiteSettingsAdmin> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<SiteSettingsAdmin>(
      `${environment.apiBaseUrl}/admin/site-settings/hero-image`,
      formData,
    );
  }

  uploadAboutImage(file: File): Observable<SiteSettingsAdmin> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<SiteSettingsAdmin>(
      `${environment.apiBaseUrl}/admin/site-settings/about-image`,
      formData,
    );
  }
}
```

- [ ] **Step 6: Write the SiteSettingsAdminService test**

`frontend/src/app/core/services/admin/site-settings-admin.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { SiteSettingsAdminService } from './site-settings-admin.service';
import { SiteSettingsAdmin } from '../../models/admin/site-settings-admin.model';

const sample: SiteSettingsAdmin = {
  heroHeadlineAr: null,
  heroHeadlineEn: null,
  heroSubtitleAr: null,
  heroSubtitleEn: null,
  heroCtaAr: null,
  heroCtaEn: null,
  heroImageUrl: null,
  aboutTextAr: null,
  aboutTextEn: null,
  aboutImageUrl: null,
  whyTitleAr: null,
  whyTitleEn: null,
  whyChooseUsItems: [],
  footerTextAr: null,
  footerTextEn: null,
  phone: null,
  whatsappNumber: null,
  instagramUrl: null,
  facebookUrl: null,
  addressAr: null,
  addressEn: null,
  googleMapsUrl: null,
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('SiteSettingsAdminService', () => {
  let service: SiteSettingsAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), SiteSettingsAdminService],
    });
    service = TestBed.inject(SiteSettingsAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('gets admin site settings', () => {
    service.getAdmin().subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    expect(req.request.method).toBe('GET');
    req.flush(sample);
  });

  it('updates site settings', () => {
    service
      .update({
        heroHeadlineAr: null,
        heroHeadlineEn: 'Welcome',
        heroSubtitleAr: null,
        heroSubtitleEn: null,
        heroCtaAr: null,
        heroCtaEn: null,
        aboutTextAr: null,
        aboutTextEn: null,
        whyTitleAr: null,
        whyTitleEn: null,
        whyChooseUsItems: [],
        footerTextAr: null,
        footerTextEn: null,
        phone: null,
        whatsappNumber: null,
        instagramUrl: null,
        facebookUrl: null,
        addressAr: null,
        addressEn: null,
        googleMapsUrl: null,
      })
      .subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.heroHeadlineEn).toBe('Welcome');
    req.flush(sample);
  });

  it('uploads the hero image', () => {
    const file = new File(['x'], 'hero.jpg');
    service.uploadHeroImage(file).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings/hero-image`);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush(sample);
  });

  it('uploads the about image', () => {
    const file = new File(['x'], 'about.jpg');
    service.uploadAboutImage(file).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings/about-image`);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush(sample);
  });
});
```

- [ ] **Step 7: Write DashboardService**

`frontend/src/app/core/services/admin/dashboard.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { DashboardSummary } from '../../models/admin/dashboard-summary.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private readonly http: HttpClient) {}

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${environment.apiBaseUrl}/admin/dashboard/summary`);
  }
}
```

- [ ] **Step 8: Write the DashboardService test**

`frontend/src/app/core/services/admin/dashboard.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { DashboardService } from './dashboard.service';
import { DashboardSummary } from '../../models/admin/dashboard-summary.model';

describe('DashboardService', () => {
  let service: DashboardService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), DashboardService],
    });
    service = TestBed.inject(DashboardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetches the dashboard summary', () => {
    const payload: DashboardSummary = {
      totalCategories: 3,
      totalProducts: 10,
      recentProducts: [],
      featuredProducts: [],
    };
    let result: DashboardSummary | undefined;
    service.getSummary().subscribe((r) => (result = r));
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/dashboard/summary`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);
    expect(result).toEqual(payload);
  });
});
```

- [ ] **Step 9: Run the tests**

Run: `npx ng test`
Expected: all previous tests (60) pass plus 26 new ones (9 `CategoryAdminService` + 12 `ProductAdminService` + 4 `SiteSettingsAdminService` + 1 `DashboardService`) — 86 total.

- [ ] **Step 10: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 11: Commit**

```bash
git add frontend/src/app/core/services/admin
git commit -m "feat(frontend): add admin HTTP services for categories, products, site settings, and dashboard"
```

---

### Task 4: Shared ConfirmDialog component

**Files:**
- Create: `frontend/src/app/shared/admin/confirm-dialog/confirm-dialog.ts`
- Create: `frontend/src/app/shared/admin/confirm-dialog/confirm-dialog.html`
- Create: `frontend/src/app/shared/admin/confirm-dialog/confirm-dialog.scss`
- Create: `frontend/src/app/shared/admin/confirm-dialog/confirm-dialog.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Produces: `ConfirmDialog` (`message: string` required input, `confirmLabelKey`/`cancelLabelKey: string` inputs defaulting to `'admin.common.confirm'`/`'admin.common.cancel'`, `open()`/`close()` methods, `confirmed` output) — every destructive-action task (categories, products, images) consumes this.

This is the **first** task to introduce the top-level `"admin"` i18n namespace — create it fresh in both files (there is no existing `"admin"` key to merge into yet).

- [ ] **Step 1: Write the component**

`frontend/src/app/shared/admin/confirm-dialog/confirm-dialog.ts`:
```typescript
import { Component, ElementRef, ViewChild, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-confirm-dialog',
  imports: [TranslatePipe],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
})
export class ConfirmDialog {
  readonly message = input.required<string>();
  readonly confirmLabelKey = input<string>('admin.common.confirm');
  readonly cancelLabelKey = input<string>('admin.common.cancel');

  readonly confirmed = output<void>();

  @ViewChild('dialogEl') private readonly dialogEl!: ElementRef<HTMLDialogElement>;

  open(): void {
    this.dialogEl.nativeElement.showModal();
  }

  close(): void {
    this.dialogEl.nativeElement.close();
  }

  onConfirm(): void {
    this.close();
    this.confirmed.emit();
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/shared/admin/confirm-dialog/confirm-dialog.html`:
```html
<dialog #dialogEl class="confirm-dialog" (cancel)="close()">
  <p class="confirm-dialog__message">{{ message() }}</p>
  <div class="confirm-dialog__actions">
    <button type="button" class="confirm-dialog__cancel" (click)="close()">
      {{ cancelLabelKey() | translate }}
    </button>
    <button type="button" class="confirm-dialog__confirm" (click)="onConfirm()">
      {{ confirmLabelKey() | translate }}
    </button>
  </div>
</dialog>
```

`frontend/src/app/shared/admin/confirm-dialog/confirm-dialog.scss`:
```scss
.confirm-dialog {
  border: none;
  border-radius: var(--radius-md);
  padding: var(--space-5);
  max-width: 24rem;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);

  &::backdrop {
    background: rgba(0, 0, 0, 0.4);
  }
}

.confirm-dialog__message {
  margin: 0 0 var(--space-4);
  color: var(--color-text);
}

.confirm-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}

.confirm-dialog__cancel,
.confirm-dialog__confirm {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-sm);
  font: inherit;
  cursor: pointer;
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  color: var(--color-text);

  &:focus-visible {
    outline: 2px solid var(--color-teal);
    outline-offset: 2px;
  }
}

.confirm-dialog__confirm {
  background-color: var(--color-orange);
  border-color: var(--color-orange);
  color: var(--color-white);
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/shared/admin/confirm-dialog/confirm-dialog.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<ConfirmDialog>;
  let showModalSpy: ReturnType<typeof vi.fn>;
  let closeSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    showModalSpy = vi.fn();
    closeSpy = vi.fn();
    HTMLDialogElement.prototype.showModal = showModalSpy;
    HTMLDialogElement.prototype.close = closeSpy;

    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('message', 'Delete this item?');
    await fixture.whenStable();
  });

  it('renders the message', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Delete this item?');
  });

  it('opens and closes the native dialog', () => {
    fixture.componentInstance.open();
    expect(showModalSpy).toHaveBeenCalled();

    fixture.componentInstance.close();
    expect(closeSpy).toHaveBeenCalled();
  });

  it('emits confirmed and closes when the confirm button is clicked', () => {
    let confirmedCount = 0;
    fixture.componentRef.instance.confirmed.subscribe(() => confirmedCount++);

    const confirmButton = (fixture.nativeElement as HTMLElement).querySelector(
      '.confirm-dialog__confirm',
    ) as HTMLButtonElement;
    confirmButton.click();

    expect(confirmedCount).toBe(1);
    expect(closeSpy).toHaveBeenCalled();
  });
});
```

- [ ] **Step 4: Create the admin i18n namespace**

Add to `frontend/public/i18n/en.json`, as a new top-level key (alongside the existing `nav`/`language`/`common`/`footer`/`home`/`categories`/`categoryDetail`/`productDetail` keys — do not touch any of those):
```json
"admin": {
  "common": {
    "confirm": "Confirm",
    "cancel": "Cancel"
  }
}
```

Add to `frontend/public/i18n/ar.json`:
```json
"admin": {
  "common": {
    "confirm": "تأكيد",
    "cancel": "إلغاء"
  }
}
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests (86) pass plus 3 new ones.

- [ ] **Step 6: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/app/shared/admin/confirm-dialog frontend/public/i18n
git commit -m "feat(frontend): add shared admin ConfirmDialog component"
```

---

### Task 5: Shared ImageUploadField component

**Files:**
- Create: `frontend/src/app/shared/admin/image-upload-field/image-upload-field.ts`
- Create: `frontend/src/app/shared/admin/image-upload-field/image-upload-field.html`
- Create: `frontend/src/app/shared/admin/image-upload-field/image-upload-field.scss`
- Create: `frontend/src/app/shared/admin/image-upload-field/image-upload-field.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Produces: `ImageUploadField` (`currentImageUrl: string | null` input, `uploading: boolean` input, `errorMessage: string | null` input, `fileSelected: File` output) — a purely presentational single-image upload widget. It never calls any HTTP service itself; the parent (category form, Website Settings form) owns the actual upload call and its loading/error state. Consumed by Tasks 10 (category form) and 15 (Website Settings form).

- [ ] **Step 1: Write the component**

`frontend/src/app/shared/admin/image-upload-field/image-upload-field.ts`:
```typescript
import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-image-upload-field',
  imports: [TranslatePipe],
  templateUrl: './image-upload-field.html',
  styleUrl: './image-upload-field.scss',
})
export class ImageUploadField {
  readonly currentImageUrl = input<string | null>(null);
  readonly uploading = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);

  readonly fileSelected = output<File>();

  readonly previewUrl = signal<string | null>(null);

  onFileChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) {
      return;
    }
    this.previewUrl.set(URL.createObjectURL(file));
    this.fileSelected.emit(file);
    target.value = '';
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/shared/admin/image-upload-field/image-upload-field.html`:
```html
<div class="image-upload-field">
  @if (previewUrl() || currentImageUrl()) {
    <img class="image-upload-field__preview" [src]="(previewUrl() ?? currentImageUrl())!" alt="" />
  } @else {
    <div class="image-upload-field__preview media-placeholder" aria-hidden="true"></div>
  }

  <label class="image-upload-field__label">
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      [disabled]="uploading()"
      (change)="onFileChange($event)"
    />
    <span>{{ (uploading() ? 'admin.common.uploading' : 'admin.common.chooseImage') | translate }}</span>
  </label>

  @if (errorMessage()) {
    <p class="image-upload-field__error" role="alert">{{ errorMessage() }}</p>
  }
</div>
```

`frontend/src/app/shared/admin/image-upload-field/image-upload-field.scss`:
```scss
.image-upload-field {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

.image-upload-field__preview {
  width: 10rem;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: var(--radius-md);
}

.image-upload-field__label {
  display: inline-flex;
  align-items: center;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 0.9rem;

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    overflow: hidden;
  }

  &:focus-within {
    outline: 2px solid var(--color-teal);
    outline-offset: 2px;
  }
}

.image-upload-field__error {
  color: var(--color-orange);
  font-size: 0.875rem;
  margin: 0;
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/shared/admin/image-upload-field/image-upload-field.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { ImageUploadField } from './image-upload-field';

describe('ImageUploadField', () => {
  let fixture: ComponentFixture<ImageUploadField>;

  beforeEach(async () => {
    URL.createObjectURL = vi.fn(() => 'blob:mock-url');

    await TestBed.configureTestingModule({
      imports: [ImageUploadField],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ImageUploadField);
    await fixture.whenStable();
  });

  it('shows a placeholder when there is no current image', () => {
    expect((fixture.nativeElement as HTMLElement).querySelector('.media-placeholder')).toBeTruthy();
  });

  it('shows the current image when provided', async () => {
    fixture.componentRef.setInput('currentImageUrl', 'https://example.com/a.jpg');
    await fixture.whenStable();
    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://example.com/a.jpg');
  });

  it('emits the selected file and shows a preview', async () => {
    let emitted: File | undefined;
    fixture.componentRef.instance.fileSelected.subscribe((f) => (emitted = f));

    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(emitted).toBe(file);
    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(img?.getAttribute('src')).toBe('blob:mock-url');
  });

  it('disables the file input while uploading', async () => {
    fixture.componentRef.setInput('uploading', true);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });

  it('shows an error message when provided', async () => {
    fixture.componentRef.setInput('errorMessage', 'Upload failed');
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('Upload failed');
  });
});
```

- [ ] **Step 4: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` → `"common"` object (alongside the `confirm`/`cancel` keys from Task 4):
```json
"admin": {
  "common": {
    "confirm": "Confirm",
    "cancel": "Cancel",
    "uploading": "Uploading...",
    "chooseImage": "Choose image"
  }
}
```

Add to `frontend/public/i18n/ar.json`'s `"admin"` → `"common"` object:
```json
"admin": {
  "common": {
    "confirm": "تأكيد",
    "cancel": "إلغاء",
    "uploading": "جارٍ الرفع...",
    "chooseImage": "اختر صورة"
  }
}
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests (89) pass plus 5 new ones.

- [ ] **Step 6: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/app/shared/admin/image-upload-field frontend/public/i18n
git commit -m "feat(frontend): add shared admin ImageUploadField component"
```

---

### Task 6: Admin login page

**Files:**
- Create: `frontend/src/app/features/admin/login/admin-login.ts`
- Create: `frontend/src/app/features/admin/login/admin-login.html`
- Create: `frontend/src/app/features/admin/login/admin-login.scss`
- Create: `frontend/src/app/features/admin/login/admin-login.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `AuthService` (Task 2).
- Produces: `AdminLogin` component. Not yet wired into routing — Task 7 adds the `/admin/login` route alongside the guarded `/admin` layout route.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/login/admin-login.ts`:
```typescript
import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-login',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './admin-login.html',
  styleUrl: './admin-login.scss',
})
export class AdminLogin {
  readonly form = this.formBuilder.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  readonly submitting = signal(false);
  readonly errorKey = signal<string | null>(null);

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorKey.set(null);
    this.submitting.set(true);
    const { username, password } = this.form.getRawValue();

    this.authService.login(username, password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/admin']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorKey.set(
          err?.status === 401 ? 'admin.login.invalidCredentials' : 'admin.common.unexpectedError',
        );
      },
    });
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/login/admin-login.html`:
```html
<div class="admin-login">
  <form class="admin-login__form" [formGroup]="form" (ngSubmit)="submit()">
    <h1>{{ 'admin.login.title' | translate }}</h1>

    <label class="admin-login__field">
      <span>{{ 'admin.login.username' | translate }}</span>
      <input type="text" formControlName="username" autocomplete="username" />
      @if (form.controls.username.touched && form.controls.username.invalid) {
        <span class="admin-login__field-error">{{ 'admin.login.usernameRequired' | translate }}</span>
      }
    </label>

    <label class="admin-login__field">
      <span>{{ 'admin.login.password' | translate }}</span>
      <input type="password" formControlName="password" autocomplete="current-password" />
      @if (form.controls.password.touched && form.controls.password.invalid) {
        <span class="admin-login__field-error">{{ 'admin.login.passwordRequired' | translate }}</span>
      }
    </label>

    @if (errorKey()) {
      <p class="admin-login__error" role="alert">{{ errorKey()! | translate }}</p>
    }

    <button type="submit" [disabled]="submitting()">
      {{ (submitting() ? 'admin.login.submitting' : 'admin.login.submit') | translate }}
    </button>
  </form>
</div>
```

`frontend/src/app/features/admin/login/admin-login.scss`:
```scss
.admin-login {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-page);
  padding: var(--space-4);
}

.admin-login__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
  max-width: 22rem;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-5);

  h1 {
    margin: 0;
    font-size: 1.25rem;
    text-align: center;
  }
}

.admin-login__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: 0.9rem;

  input {
    padding: var(--space-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font: inherit;

    &:focus-visible {
      outline: 2px solid var(--color-teal);
      outline-offset: 2px;
    }
  }
}

.admin-login__field-error,
.admin-login__error {
  color: var(--color-orange);
  font-size: 0.85rem;
}

.admin-login__form button {
  padding: var(--space-3);
  border: none;
  border-radius: var(--radius-sm);
  background-color: var(--color-teal);
  color: var(--color-white);
  font: inherit;
  font-weight: 600;
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  &:not(:disabled):hover {
    background-color: var(--color-brown);
  }
}
```

- [ ] **Step 3: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` object (alongside the existing `"common"` object from Tasks 4-5):
```json
"login": {
  "title": "Admin Login",
  "username": "Username",
  "password": "Password",
  "usernameRequired": "Username is required.",
  "passwordRequired": "Password is required.",
  "invalidCredentials": "Invalid username or password.",
  "submit": "Log In",
  "submitting": "Logging in..."
}
```

Add `"unexpectedError": "Something went wrong. Please try again."` to `frontend/public/i18n/en.json`'s `"admin"` → `"common"` object (alongside `confirm`/`cancel`/`uploading`/`chooseImage`) — this generic key is reused by every later admin form's catch-all error case.

Add to `frontend/public/i18n/ar.json`'s `"admin"` object:
```json
"login": {
  "title": "تسجيل دخول المسؤول",
  "username": "اسم المستخدم",
  "password": "كلمة المرور",
  "usernameRequired": "اسم المستخدم مطلوب.",
  "passwordRequired": "كلمة المرور مطلوبة.",
  "invalidCredentials": "اسم المستخدم أو كلمة المرور غير صحيحة.",
  "submit": "تسجيل الدخول",
  "submitting": "جارٍ تسجيل الدخول..."
}
```

Add `"unexpectedError": "حدث خطأ ما. يرجى المحاولة مرة أخرى."` to `frontend/public/i18n/ar.json`'s `"admin"` → `"common"` object.

- [ ] **Step 4: Write the test**

`frontend/src/app/features/admin/login/admin-login.spec.ts`:
```typescript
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
    req.flush({ admin: { login: { invalidCredentials: 'Invalid username or password.' } } }),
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
});
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests (94) pass plus 3 new ones.

- [ ] **Step 6: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/app/features/admin/login frontend/public/i18n
git commit -m "feat(frontend): add admin login page"
```

---

### Task 7: Admin layout, sidebar, and route wiring

**Files:**
- Create: `frontend/src/app/layout/admin-sidebar/admin-sidebar.ts`
- Create: `frontend/src/app/layout/admin-sidebar/admin-sidebar.html`
- Create: `frontend/src/app/layout/admin-sidebar/admin-sidebar.scss`
- Create: `frontend/src/app/layout/admin-sidebar/admin-sidebar.spec.ts`
- Create: `frontend/src/app/layout/admin-layout/admin-layout.ts`
- Create: `frontend/src/app/layout/admin-layout/admin-layout.html`
- Create: `frontend/src/app/layout/admin-layout/admin-layout.scss`
- Create: `frontend/src/app/layout/admin-layout/admin-layout.spec.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `AuthService` (Task 2), `authGuard` (Task 2), `AdminLogin` (Task 6), `Logo` (existing Phase 3 shared component).
- Produces: `AdminSidebar`, `AdminLayout`, and the `/admin/login` + guarded `/admin` parent route. **The `/admin` route's `children` array starts empty in this task** — Tasks 8, 9, 10, 11, 12, 14, and 15 each append their own one-line route entry to that array as part of their own file list. Never remove or reorder a sibling entry another task added; only add your own.

- [ ] **Step 1: Write AdminSidebar**

`frontend/src/app/layout/admin-sidebar/admin-sidebar.ts`:
```typescript
import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../../core/services/auth.service';
import { Logo } from '../../shared/logo/logo';

@Component({
  selector: 'app-admin-sidebar',
  imports: [RouterLink, RouterLinkActive, TranslatePipe, Logo],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss',
})
export class AdminSidebar {
  readonly isMobileMenuOpen = signal(false);

  constructor(
    readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/admin/login']);
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/layout/admin-sidebar/admin-sidebar.html`:
```html
<button
  type="button"
  class="admin-sidebar__toggle"
  [attr.aria-expanded]="isMobileMenuOpen()"
  aria-controls="admin-sidebar-nav"
  [attr.aria-label]="(isMobileMenuOpen() ? 'admin.sidebar.closeMenu' : 'admin.sidebar.openMenu') | translate"
  (click)="toggleMobileMenu()"
>
  <span class="admin-sidebar__toggle-bar"></span>
  <span class="admin-sidebar__toggle-bar"></span>
  <span class="admin-sidebar__toggle-bar"></span>
</button>

<aside id="admin-sidebar-nav" class="admin-sidebar" [class.admin-sidebar--open]="isMobileMenuOpen()">
  <app-logo></app-logo>

  <nav class="admin-sidebar__nav">
    <a
      routerLink="/admin"
      routerLinkActive="is-active"
      [routerLinkActiveOptions]="{ exact: true }"
      (click)="closeMobileMenu()"
    >
      {{ 'admin.sidebar.dashboard' | translate }}
    </a>
    <a routerLink="/admin/categories" routerLinkActive="is-active" (click)="closeMobileMenu()">
      {{ 'admin.sidebar.categories' | translate }}
    </a>
    <a routerLink="/admin/products" routerLinkActive="is-active" (click)="closeMobileMenu()">
      {{ 'admin.sidebar.products' | translate }}
    </a>
    <a routerLink="/admin/featured" routerLinkActive="is-active" (click)="closeMobileMenu()">
      {{ 'admin.sidebar.featured' | translate }}
    </a>
    <a routerLink="/admin/settings" routerLinkActive="is-active" (click)="closeMobileMenu()">
      {{ 'admin.sidebar.settings' | translate }}
    </a>
  </nav>

  <button type="button" class="admin-sidebar__logout" (click)="logout()">
    {{ 'admin.sidebar.logout' | translate }}
  </button>
</aside>
```

`frontend/src/app/layout/admin-sidebar/admin-sidebar.scss`:
```scss
.admin-sidebar__toggle {
  display: none;
  flex-direction: column;
  gap: 4px;
  background: none;
  border: none;
  padding: var(--space-2);
  cursor: pointer;
  position: fixed;
  top: var(--space-2);
  inset-inline-start: var(--space-2);
  z-index: 60;

  &:focus-visible {
    outline: 2px solid var(--color-teal);
    outline-offset: 2px;
  }
}

.admin-sidebar__toggle-bar {
  width: 22px;
  height: 2px;
  background-color: var(--color-text);
}

.admin-sidebar {
  width: 16rem;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-4);
  background-color: var(--color-surface);
  border-inline-end: 1px solid var(--color-border);
  min-height: 100dvh;
}

.admin-sidebar__nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);

  a {
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-sm);
    text-decoration: none;
    color: var(--color-text);
    font-weight: 500;

    &:hover,
    &.is-active {
      background-color: var(--color-page);
      color: var(--color-teal);
    }

    &:focus-visible {
      outline: 2px solid var(--color-teal);
      outline-offset: 2px;
    }
  }
}

.admin-sidebar__logout {
  margin-top: auto;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: none;
  cursor: pointer;
  font: inherit;
  color: var(--color-text);
  text-align: start;

  &:hover {
    color: var(--color-orange);
  }
}

@media (max-width: 768px) {
  .admin-sidebar__toggle {
    display: flex;
  }

  .admin-sidebar {
    display: none;
    position: fixed;
    inset-block: 0;
    inset-inline-start: 0;
    z-index: 50;

    &--open {
      display: flex;
    }
  }
}
```

- [ ] **Step 3: Write the AdminSidebar test**

`frontend/src/app/layout/admin-sidebar/admin-sidebar.spec.ts`:
```typescript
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
```

- [ ] **Step 4: Write AdminLayout**

`frontend/src/app/layout/admin-layout/admin-layout.ts`:
```typescript
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AdminSidebar } from '../admin-sidebar/admin-sidebar';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, AdminSidebar],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
})
export class AdminLayout {}
```

`frontend/src/app/layout/admin-layout/admin-layout.html`:
```html
<div class="admin-layout">
  <app-admin-sidebar></app-admin-sidebar>
  <main class="admin-layout__content">
    <router-outlet></router-outlet>
  </main>
</div>
```

`frontend/src/app/layout/admin-layout/admin-layout.scss`:
```scss
.admin-layout {
  display: flex;
  min-height: 100dvh;
}

.admin-layout__content {
  flex: 1;
  padding: var(--space-5);
  min-width: 0;
}
```

- [ ] **Step 5: Write the AdminLayout test**

`frontend/src/app/layout/admin-layout/admin-layout.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { AdminLayout } from './admin-layout';

describe('AdminLayout', () => {
  let fixture: ComponentFixture<AdminLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminLayout],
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

    fixture = TestBed.createComponent(AdminLayout);
    await fixture.whenStable();
  });

  it('renders the sidebar and a router outlet', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-admin-sidebar')).toBeTruthy();
    expect(el.querySelector('main.admin-layout__content')).toBeTruthy();
  });
});
```

- [ ] **Step 6: Wire the routes**

`frontend/src/app/app.routes.ts`:
```typescript
import { Routes } from '@angular/router';

import { PublicLayout } from './layout/public-layout/public-layout';
import { Home } from './features/home/home';
import { Categories } from './features/categories/categories';
import { CategoryDetail } from './features/category-detail/category-detail';
import { ProductDetail } from './features/product-detail/product-detail';
import { AdminLogin } from './features/admin/login/admin-login';
import { AdminLayout } from './layout/admin-layout/admin-layout';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', component: Home, title: 'SHAMS Printing' },
      { path: 'categories', component: Categories, title: 'Categories | SHAMS Printing' },
      { path: 'categories/:categoryId', component: CategoryDetail, title: 'Category | SHAMS Printing' },
      { path: 'products/:productId', component: ProductDetail, title: 'Product | SHAMS Printing' },
    ],
  },
  { path: 'admin/login', component: AdminLogin, title: 'Admin Login | SHAMS Printing' },
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [authGuard],
    children: [
      // Tasks 8, 9, 10, 11, 12, 14, 15 each append one entry here.
    ],
  },
  { path: '**', redirectTo: '' },
];
```

(The previous top-level `{ path: '**', redirectTo: '' }` living inside the `PublicLayout` children array moves to the routes array's own top level, since `/admin/**` paths must not be swallowed by the public wildcard — a request for an undefined route still falls through to `''` either way, but it must not shadow `/admin/login` or `/admin`, which a wildcard placed too early would do. Placing it last, outside `PublicLayout`'s children, is both correct and simpler.)

- [ ] **Step 7: Run the tests**

Run: `npx ng test`
Expected: all previous tests (97) pass plus 4 new ones (3 AdminSidebar + 1 AdminLayout).

- [ ] **Step 8: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 9: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` object:
```json
"sidebar": {
  "dashboard": "Dashboard",
  "categories": "Categories",
  "products": "Products",
  "featured": "Our Work",
  "settings": "Website Settings",
  "logout": "Logout",
  "openMenu": "Open menu",
  "closeMenu": "Close menu"
}
```

Add to `frontend/public/i18n/ar.json`'s `"admin"` object:
```json
"sidebar": {
  "dashboard": "لوحة التحكم",
  "categories": "الفئات",
  "products": "المنتجات",
  "featured": "أعمالنا",
  "settings": "إعدادات الموقع",
  "logout": "تسجيل الخروج",
  "openMenu": "فتح القائمة",
  "closeMenu": "إغلاق القائمة"
}
```

- [ ] **Step 10: Commit**

```bash
git add frontend/src/app/layout/admin-sidebar frontend/src/app/layout/admin-layout frontend/src/app/app.routes.ts frontend/public/i18n
git commit -m "feat(frontend): add admin layout, sidebar, and route wiring"
```

---

### Task 8: Dashboard overview page

**Files:**
- Create: `frontend/src/app/features/admin/dashboard/dashboard-overview.ts`
- Create: `frontend/src/app/features/admin/dashboard/dashboard-overview.html`
- Create: `frontend/src/app/features/admin/dashboard/dashboard-overview.scss`
- Create: `frontend/src/app/features/admin/dashboard/dashboard-overview.spec.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `DashboardService` (Task 3), `LoadingIndicator`/`ErrorState` (Phase 3), `LocalizedTextPipe`/`LanguageService` (Phase 3).
- Produces: `DashboardOverview`, routed at `/admin` (the `''` child of the admin layout route).

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/dashboard/dashboard-overview.ts`:
```typescript
import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { DashboardSummary } from '../../../core/models/admin/dashboard-summary.model';
import { DashboardService } from '../../../core/services/admin/dashboard.service';
import { LanguageService } from '../../../core/services/language.service';
import { LoadingIndicator } from '../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LocalizedTextPipe } from '../../../shared/pipes/localized-text.pipe';

type DashboardStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-dashboard-overview',
  imports: [RouterLink, TranslatePipe, LoadingIndicator, ErrorState, LocalizedTextPipe],
  templateUrl: './dashboard-overview.html',
  styleUrl: './dashboard-overview.scss',
})
export class DashboardOverview {
  readonly status = signal<DashboardStatus>('loading');
  readonly summary = signal<DashboardSummary | null>(null);

  constructor(
    private readonly dashboardService: DashboardService,
    destroyRef: DestroyRef,
    readonly languageService: LanguageService,
  ) {
    this.dashboardService
      .getSummary()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary.set(summary);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/dashboard/dashboard-overview.html`:
```html
@switch (status()) {
  @case ('loading') {
    <app-loading-indicator></app-loading-indicator>
  }
  @case ('error') {
    <app-error-state></app-error-state>
  }
  @case ('ready') {
    <section class="dashboard-overview">
      <h1>{{ 'admin.dashboard.title' | translate }}</h1>

      <div class="dashboard-overview__stats">
        <div class="dashboard-overview__stat">
          <span class="dashboard-overview__stat-value">{{ summary()!.totalCategories }}</span>
          <span>{{ 'admin.dashboard.totalCategories' | translate }}</span>
        </div>
        <div class="dashboard-overview__stat">
          <span class="dashboard-overview__stat-value">{{ summary()!.totalProducts }}</span>
          <span>{{ 'admin.dashboard.totalProducts' | translate }}</span>
        </div>
      </div>

      <div class="dashboard-overview__actions">
        <a routerLink="/admin/categories/new" class="dashboard-overview__action">
          {{ 'admin.dashboard.addCategory' | translate }}
        </a>
        <a routerLink="/admin/products/new" class="dashboard-overview__action">
          {{ 'admin.dashboard.addProduct' | translate }}
        </a>
      </div>

      <div class="dashboard-overview__lists">
        <div>
          <h2>{{ 'admin.dashboard.recentProducts' | translate }}</h2>
          @if (summary()!.recentProducts.length === 0) {
            <p>{{ 'admin.dashboard.noProducts' | translate }}</p>
          } @else {
            <ul>
              @for (product of summary()!.recentProducts; track product.id) {
                <li>{{ product.nameAr | localized: product.nameEn : languageService.currentLanguage() }}</li>
              }
            </ul>
          }
        </div>

        <div>
          <h2>{{ 'admin.dashboard.featuredProducts' | translate }}</h2>
          @if (summary()!.featuredProducts.length === 0) {
            <p>{{ 'admin.dashboard.noFeatured' | translate }}</p>
          } @else {
            <ul>
              @for (product of summary()!.featuredProducts; track product.id) {
                <li>{{ product.nameAr | localized: product.nameEn : languageService.currentLanguage() }}</li>
              }
            </ul>
          }
        </div>
      </div>
    </section>
  }
}
```

`frontend/src/app/features/admin/dashboard/dashboard-overview.scss`:
```scss
.dashboard-overview h1 {
  margin-block-start: 0;
}

.dashboard-overview__stats {
  display: flex;
  gap: var(--space-5);
  margin-block-end: var(--space-5);
}

.dashboard-overview__stat {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  min-width: 10rem;
}

.dashboard-overview__stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: var(--color-teal);
}

.dashboard-overview__actions {
  display: flex;
  gap: var(--space-3);
  margin-block-end: var(--space-5);
}

.dashboard-overview__action {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-teal);
  color: var(--color-white);
  text-decoration: none;
  font-weight: 600;

  &:hover {
    background-color: var(--color-brown);
  }
}

.dashboard-overview__lists {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);

  @media (min-width: 768px) {
    grid-template-columns: 1fr 1fr;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  li {
    padding: var(--space-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
  }
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/admin/dashboard/dashboard-overview.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../../environments/environment';
import { DashboardOverview } from './dashboard-overview';
import { DashboardSummary } from '../../../core/models/admin/dashboard-summary.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

describe('DashboardOverview', () => {
  let fixture: ComponentFixture<DashboardOverview>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardOverview],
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
  });

  afterEach(() => httpMock.verify());

  it('shows loading, then the summary once it resolves', async () => {
    fixture = TestBed.createComponent(DashboardOverview);
    fixture.detectChanges();
    flushTranslations(httpMock);

    expect((fixture.nativeElement as HTMLElement).querySelector('.loading-indicator')).toBeTruthy();

    const summary: DashboardSummary = {
      totalCategories: 3,
      totalProducts: 12,
      recentProducts: [
        {
          id: 'p1',
          categoryId: 'c1',
          categoryNameEn: 'Banners',
          nameAr: 'أ',
          nameEn: 'Widget',
          descriptionAr: null,
          descriptionEn: null,
          isFeatured: false,
          isActive: true,
          displayOrder: 0,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
          images: [],
        },
      ],
      featuredProducts: [],
    };
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/dashboard/summary`).flush(summary);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('3');
    expect(el.textContent).toContain('12');
    expect(el.textContent).toContain('Widget');
  });

  it('shows an error state when the request fails', async () => {
    fixture = TestBed.createComponent(DashboardOverview);
    fixture.detectChanges();
    flushTranslations(httpMock);

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/dashboard/summary`).flush('fail', {
      status: 500,
      statusText: 'Server Error',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.error-state')).toBeTruthy();
  });
});
```

- [ ] **Step 4: Wire the route**

In `frontend/src/app/app.routes.ts`, import `DashboardOverview` and add `{ path: '', component: DashboardOverview, title: 'Dashboard | SHAMS Printing' }` as the first entry in the `admin` route's `children` array (currently empty from Task 7).

- [ ] **Step 5: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` object:
```json
"dashboard": {
  "title": "Dashboard",
  "totalCategories": "Total Categories",
  "totalProducts": "Total Products",
  "addCategory": "Add Category",
  "addProduct": "Add Product",
  "recentProducts": "Recently Added Products",
  "featuredProducts": "Featured Products",
  "noProducts": "No products yet.",
  "noFeatured": "No products are featured yet."
}
```

Add to `frontend/public/i18n/ar.json`'s `"admin"` object:
```json
"dashboard": {
  "title": "لوحة التحكم",
  "totalCategories": "إجمالي الفئات",
  "totalProducts": "إجمالي المنتجات",
  "addCategory": "إضافة فئة",
  "addProduct": "إضافة منتج",
  "recentProducts": "المنتجات المضافة حديثًا",
  "featuredProducts": "المنتجات المميزة",
  "noProducts": "لا توجد منتجات حتى الآن.",
  "noFeatured": "لا توجد منتجات مميزة حتى الآن."
}
```

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests (101) pass plus 2 new ones.

- [ ] **Step 7: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/app/features/admin/dashboard frontend/src/app/app.routes.ts frontend/public/i18n
git commit -m "feat(frontend): add admin dashboard overview page"
```

---

### Task 9: Category list page

**Files:**
- Create: `frontend/src/app/features/admin/categories/category-list/category-list.ts`
- Create: `frontend/src/app/features/admin/categories/category-list/category-list.html`
- Create: `frontend/src/app/features/admin/categories/category-list/category-list.scss`
- Create: `frontend/src/app/features/admin/categories/category-list/category-list.spec.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `CategoryAdminService` (Task 3), `ConfirmDialog` (Task 4), `LoadingIndicator`/`ErrorState`/`EmptyState`/`LocalizedTextPipe` (Phase 3).
- Produces: `CategoryList`, routed at `/admin/categories`. This task introduces the shared `admin.common.active`/`inactive`/`moveUp`/`moveDown`/`edit`/`delete` i18n keys that Task 11 (product list) reuses without re-adding.
- Reorder is implemented as an adjacent-item swap (no drag-and-drop): moving a row up/down sends a single `reorder` call with both affected items' `displayOrder` values exchanged.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/categories/category-list/category-list.ts`:
```typescript
import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';
import { CategoryAdminService } from '../../../../core/services/admin/category-admin.service';
import { LanguageService } from '../../../../core/services/language.service';
import { LoadingIndicator } from '../../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../../shared/ui/error-state/error-state';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';
import { ConfirmDialog } from '../../../../shared/admin/confirm-dialog/confirm-dialog';

type CategoryListStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-category-list',
  imports: [
    RouterLink,
    TranslatePipe,
    LoadingIndicator,
    ErrorState,
    EmptyState,
    LocalizedTextPipe,
    ConfirmDialog,
  ],
  templateUrl: './category-list.html',
  styleUrl: './category-list.scss',
})
export class CategoryList {
  readonly status = signal<CategoryListStatus>('loading');
  readonly categories = signal<CategoryAdmin[]>([]);
  readonly actionErrorKey = signal<string | null>(null);

  private pendingDeleteId: string | null = null;

  constructor(
    private readonly categoryService: CategoryAdminService,
    destroyRef: DestroyRef,
    readonly languageService: LanguageService,
  ) {
    this.categoryService
      .listAdmin()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (categories) => {
          this.categories.set(categories);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }

  toggleStatus(category: CategoryAdmin): void {
    this.actionErrorKey.set(null);
    this.categoryService.setStatus(category.id, !category.isActive).subscribe({
      next: (updated) => this.replaceCategory(updated),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }

  moveUp(index: number): void {
    this.swap(index, index - 1);
  }

  moveDown(index: number): void {
    this.swap(index, index + 1);
  }

  confirmDelete(id: string): void {
    this.pendingDeleteId = id;
  }

  deleteConfirmed(): void {
    const id = this.pendingDeleteId;
    if (!id) {
      return;
    }
    this.actionErrorKey.set(null);
    this.categoryService.delete(id).subscribe({
      next: () => this.categories.update((list) => list.filter((c) => c.id !== id)),
      error: (err) =>
        this.actionErrorKey.set(
          err?.status === 409 ? 'admin.categories.deleteConflict' : 'admin.common.unexpectedError',
        ),
    });
  }

  private swap(indexA: number, indexB: number): void {
    const list = this.categories();
    if (indexB < 0 || indexB >= list.length) {
      return;
    }
    const a = list[indexA];
    const b = list[indexB];
    this.actionErrorKey.set(null);
    this.categoryService
      .reorder([
        { id: a.id, displayOrder: b.displayOrder },
        { id: b.id, displayOrder: a.displayOrder },
      ])
      .subscribe({
        next: () => {
          const next = [...list];
          next[indexA] = { ...b, displayOrder: a.displayOrder };
          next[indexB] = { ...a, displayOrder: b.displayOrder };
          next.sort((x, y) => x.displayOrder - y.displayOrder);
          this.categories.set(next);
        },
        error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
      });
  }

  private replaceCategory(updated: CategoryAdmin): void {
    this.categories.update((list) => list.map((c) => (c.id === updated.id ? updated : c)));
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/categories/category-list/category-list.html`:
```html
@switch (status()) {
  @case ('loading') {
    <app-loading-indicator></app-loading-indicator>
  }
  @case ('error') {
    <app-error-state></app-error-state>
  }
  @case ('ready') {
    <section class="category-list">
      <div class="category-list__header">
        <h1>{{ 'admin.categories.title' | translate }}</h1>
        <a routerLink="/admin/categories/new" class="category-list__add">
          {{ 'admin.categories.add' | translate }}
        </a>
      </div>

      @if (actionErrorKey()) {
        <p class="category-list__error" role="alert">{{ actionErrorKey()! | translate }}</p>
      }

      @if (categories().length === 0) {
        <app-empty-state [message]="'admin.categories.empty' | translate"></app-empty-state>
      } @else {
        <table class="category-list__table">
          <thead>
            <tr>
              <th>{{ 'admin.categories.columnName' | translate }}</th>
              <th>{{ 'admin.categories.columnStatus' | translate }}</th>
              <th>{{ 'admin.categories.columnActions' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (category of categories(); track category.id; let i = $index) {
              <tr>
                <td>
                  {{ category.nameAr | localized: category.nameEn : languageService.currentLanguage() }}
                </td>
                <td>
                  <button type="button" (click)="toggleStatus(category)">
                    {{ (category.isActive ? 'admin.common.active' : 'admin.common.inactive') | translate }}
                  </button>
                </td>
                <td class="category-list__actions">
                  <button
                    type="button"
                    [disabled]="i === 0"
                    (click)="moveUp(i)"
                    [attr.aria-label]="'admin.common.moveUp' | translate"
                  >
                    &#9650;
                  </button>
                  <button
                    type="button"
                    [disabled]="i === categories().length - 1"
                    (click)="moveDown(i)"
                    [attr.aria-label]="'admin.common.moveDown' | translate"
                  >
                    &#9660;
                  </button>
                  <a [routerLink]="['/admin/categories', category.id, 'edit']">
                    {{ 'admin.common.edit' | translate }}
                  </a>
                  <button type="button" (click)="confirmDelete(category.id); deleteDialog.open()">
                    {{ 'admin.common.delete' | translate }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>
  }
}

<app-confirm-dialog
  #deleteDialog
  [message]="'admin.categories.deleteConfirm' | translate"
  (confirmed)="deleteConfirmed()"
></app-confirm-dialog>
```

`frontend/src/app/features/admin/categories/category-list/category-list.scss`:
```scss
.category-list__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-block-end: var(--space-4);

  h1 {
    margin: 0;
  }
}

.category-list__add {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-teal);
  color: var(--color-white);
  text-decoration: none;
  font-weight: 600;
}

.category-list__error {
  color: var(--color-orange);
  margin-block-end: var(--space-3);
}

.category-list__table {
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    text-align: start;
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--color-border);
  }
}

.category-list__actions {
  display: flex;
  gap: var(--space-2);
  align-items: center;

  button,
  a {
    font: inherit;
    cursor: pointer;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background-color: var(--color-surface);
    color: var(--color-text);
    padding: var(--space-1) var(--space-2);
    text-decoration: none;

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    &:focus-visible {
      outline: 2px solid var(--color-teal);
      outline-offset: 2px;
    }
  }
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/admin/categories/category-list/category-list.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { CategoryList } from './category-list';
import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const categoryA: CategoryAdmin = {
  id: 'c1',
  nameAr: 'أ',
  nameEn: 'A',
  descriptionAr: null,
  descriptionEn: null,
  imageUrl: null,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};
const categoryB: CategoryAdmin = {
  id: 'c2',
  nameAr: 'ب',
  nameEn: 'B',
  descriptionAr: null,
  descriptionEn: null,
  imageUrl: null,
  isActive: true,
  displayOrder: 1,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CategoryList', () => {
  let fixture: ComponentFixture<CategoryList>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // vi.fn()'s Mock type includes a construct signature not structurally assignable to
    // HTMLDialogElement's plain-method prototype members under this project's TS/vitest
    // versions — cast through `unknown`, as established in Task 4. Runtime behavior (the
    // spy still intercepts the real call) is unaffected.
    HTMLDialogElement.prototype.showModal = vi.fn() as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn() as unknown as (returnValue?: string) => void;
  });

  async function setup(categories: CategoryAdmin[]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CategoryList],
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
    fixture = TestBed.createComponent(CategoryList);
    fixture.detectChanges();
    flushTranslations(httpMock);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush(categories);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => httpMock.verify());

  it('renders a row per category', async () => {
    await setup([categoryA, categoryB]);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr').length).toBe(2);
  });

  it('shows an empty state when there are no categories', async () => {
    await setup([]);
    expect((fixture.nativeElement as HTMLElement).querySelector('.empty-state')).toBeTruthy();
  });

  it('toggles a category status', async () => {
    await setup([categoryA]);

    const toggleButton = (fixture.nativeElement as HTMLElement).querySelector(
      'tbody tr td:nth-child(2) button',
    ) as HTMLButtonElement;
    toggleButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1/status`);
    expect(req.request.body).toEqual({ isActive: false });
    req.flush({ ...categoryA, isActive: false });

    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.categories()[0].isActive).toBe(false);
  });

  it('swaps display order when moving the first row down', async () => {
    await setup([categoryA, categoryB]);

    const actionButtons = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.category-list__actions button',
    );
    (actionButtons[1] as HTMLButtonElement).click(); // row 0's second button = move down

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/reorder`);
    expect(req.request.body).toEqual({
      items: [
        { id: 'c1', displayOrder: 1 },
        { id: 'c2', displayOrder: 0 },
      ],
    });
    req.flush(null);

    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.categories().map((c) => c.id)).toEqual(['c2', 'c1']);
  });

  it('deletes a category after confirmation', async () => {
    await setup([categoryA]);

    fixture.componentInstance.confirmDelete('c1');
    fixture.componentInstance.deleteConfirmed();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush(null);

    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.categories().length).toBe(0);
  });

  it('shows a conflict message when deleting a category that still has products', async () => {
    await setup([categoryA]);

    fixture.componentInstance.confirmDelete('c1');
    fixture.componentInstance.deleteConfirmed();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush('Conflict', {
      status: 409,
      statusText: 'Conflict',
    });

    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.actionErrorKey()).toBe('admin.categories.deleteConflict');
  });
});
```

- [ ] **Step 4: Wire the route**

In `frontend/src/app/app.routes.ts`, import `CategoryList` and add `{ path: 'categories', component: CategoryList, title: 'Manage Categories | SHAMS Printing' }` to the `admin` route's `children` array, alongside the `''` entry Task 8 added.

- [ ] **Step 5: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` object:
```json
"categories": {
  "title": "Categories",
  "add": "Add Category",
  "empty": "No categories yet. Add your first one.",
  "columnName": "Name",
  "columnStatus": "Status",
  "columnActions": "Actions",
  "deleteConfirm": "Delete this category? This cannot be undone.",
  "deleteConflict": "This category still has products assigned to it and cannot be deleted."
}
```

Add `"active": "Active", "inactive": "Inactive", "moveUp": "Move up", "moveDown": "Move down", "edit": "Edit", "delete": "Delete"` to `frontend/public/i18n/en.json`'s `"admin"` → `"common"` object.

Add to `frontend/public/i18n/ar.json`'s `"admin"` object:
```json
"categories": {
  "title": "الفئات",
  "add": "إضافة فئة",
  "empty": "لا توجد فئات حتى الآن. أضف الأولى.",
  "columnName": "الاسم",
  "columnStatus": "الحالة",
  "columnActions": "الإجراءات",
  "deleteConfirm": "حذف هذه الفئة؟ لا يمكن التراجع عن هذا الإجراء.",
  "deleteConflict": "لا تزال هذه الفئة تحتوي على منتجات مرتبطة بها ولا يمكن حذفها."
}
```

Add `"active": "نشط", "inactive": "غير نشط", "moveUp": "تحريك للأعلى", "moveDown": "تحريك للأسفل", "edit": "تعديل", "delete": "حذف"` to `frontend/public/i18n/ar.json`'s `"admin"` → `"common"` object.

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests (103) pass plus 6 new ones.

- [ ] **Step 7: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/app/features/admin/categories/category-list frontend/src/app/app.routes.ts frontend/public/i18n
git commit -m "feat(frontend): add admin category list page"
```

---

### Task 10: Category create/edit form

**Files:**
- Create: `frontend/src/app/features/admin/categories/category-form/category-form.ts`
- Create: `frontend/src/app/features/admin/categories/category-form/category-form.html`
- Create: `frontend/src/app/features/admin/categories/category-form/category-form.scss`
- Create: `frontend/src/app/features/admin/categories/category-form/category-form.spec.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `CategoryAdminService` (Task 3), `ImageUploadField` (Task 5), `ApiError` (Task 1).
- Produces: `CategoryForm`, routed at both `/admin/categories/new` and `/admin/categories/:categoryId/edit` — the SAME component handles create and edit, branching on whether `route.snapshot.paramMap.get('categoryId')` is present. This task introduces the shared `admin.common.save`/`saving`/`saved`/`backToList` keys that Tasks 12 and 15 reuse without re-adding.
- On create success, navigates to the edit route for the new category's id (so the admin can immediately upload its image). On edit, stays on the page and shows an inline "Saved" message.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/categories/category-form/category-form.ts`:
```typescript
import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { CategoryAdmin, CategoryUpsertPayload } from '../../../../core/models/admin/category-admin.model';
import { CategoryAdminService } from '../../../../core/services/admin/category-admin.service';
import { ApiError } from '../../../../core/models/api-error.model';
import { LoadingIndicator } from '../../../../shared/ui/loading-indicator/loading-indicator';
import { ImageUploadField } from '../../../../shared/admin/image-upload-field/image-upload-field';

type CategoryFormStatus = 'loading' | 'ready' | 'notFound';

type CategoryFormGroup = FormGroup<{
  nameAr: FormControl<string>;
  nameEn: FormControl<string>;
  descriptionAr: FormControl<string>;
  descriptionEn: FormControl<string>;
}>;

@Component({
  selector: 'app-category-form',
  imports: [RouterLink, ReactiveFormsModule, TranslatePipe, LoadingIndicator, ImageUploadField],
  templateUrl: './category-form.html',
  styleUrl: './category-form.scss',
})
export class CategoryForm {
  // Built in the constructor body (not as a field initializer): with `target: ES2022`,
  // field initializers run under `useDefineForClassFields` semantics, which execute in
  // declaration order *before* the constructor body assigns parameter properties. A
  // field initializer referencing `this.formBuilder` here would read it before it's set,
  // triggering TS2729 ("used before its initialization") — the same issue Task 6 hit.
  readonly form: CategoryFormGroup;

  readonly categoryId = signal<string | null>(null);
  readonly status = signal<CategoryFormStatus>('ready');
  readonly category = signal<CategoryAdmin | null>(null);
  readonly saving = signal(false);
  readonly saveSuccess = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});
  readonly imageUploading = signal(false);
  readonly imageErrorKey = signal<string | null>(null);

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly categoryService: CategoryAdminService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    destroyRef: DestroyRef,
  ) {
    this.form = this.formBuilder.nonNullable.group({
      nameAr: ['', Validators.required],
      nameEn: ['', Validators.required],
      descriptionAr: [''],
      descriptionEn: [''],
    });

    const id = this.route.snapshot.paramMap.get('categoryId');
    if (id) {
      this.categoryId.set(id);
      this.status.set('loading');
      this.categoryService
        .getAdmin(id)
        .pipe(takeUntilDestroyed(destroyRef))
        .subscribe({
          next: (category) => {
            this.category.set(category);
            this.form.setValue({
              nameAr: category.nameAr,
              nameEn: category.nameEn,
              descriptionAr: category.descriptionAr ?? '',
              descriptionEn: category.descriptionEn ?? '',
            });
            this.status.set('ready');
          },
          error: (err) => this.status.set(err?.status === 404 ? 'notFound' : 'ready'),
        });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.saveSuccess.set(false);
    this.errorKey.set(null);
    this.fieldErrors.set({});

    const raw = this.form.getRawValue();
    const payload: CategoryUpsertPayload = {
      nameAr: raw.nameAr,
      nameEn: raw.nameEn,
      descriptionAr: raw.descriptionAr || null,
      descriptionEn: raw.descriptionEn || null,
    };

    const id = this.categoryId();
    const request = id ? this.categoryService.update(id, payload) : this.categoryService.create(payload);

    request.subscribe({
      next: (category) => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        if (!id) {
          this.router.navigate(['/admin/categories', category.id, 'edit']);
        } else {
          this.category.set(category);
        }
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  onImageSelected(file: File): void {
    const id = this.categoryId();
    if (!id) {
      return;
    }
    this.imageUploading.set(true);
    this.imageErrorKey.set(null);
    this.categoryService.uploadImage(id, file).subscribe({
      next: (category) => {
        this.category.set(category);
        this.imageUploading.set(false);
      },
      error: () => {
        this.imageUploading.set(false);
        this.imageErrorKey.set('admin.common.unexpectedError');
      },
    });
  }

  private handleSaveError(err: unknown): void {
    this.saving.set(false);
    const apiError = (err as { error?: ApiError })?.error;
    if (apiError?.code === 'VALIDATION_FAILED') {
      const map: Record<string, string> = {};
      for (const fieldError of apiError.fieldErrors) {
        map[fieldError.field] = fieldError.message;
      }
      this.fieldErrors.set(map);
      return;
    }
    this.errorKey.set('admin.common.unexpectedError');
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/categories/category-form/category-form.html`:
```html
@switch (status()) {
  @case ('loading') {
    <app-loading-indicator></app-loading-indicator>
  }
  @case ('notFound') {
    <p role="alert">{{ 'admin.categories.notFound' | translate }}</p>
  }
  @case ('ready') {
    <section class="category-form">
      <h1>{{ (categoryId() ? 'admin.categories.editTitle' : 'admin.categories.addTitle') | translate }}</h1>

      <form [formGroup]="form" (ngSubmit)="submit()">
        <label class="category-form__field">
          <span>{{ 'admin.categories.nameAr' | translate }}</span>
          <input type="text" formControlName="nameAr" dir="rtl" />
          @if (fieldErrors()['nameAr']) {
            <span class="category-form__field-error">{{ fieldErrors()['nameAr'] }}</span>
          } @else if (form.controls.nameAr.touched && form.controls.nameAr.invalid) {
            <span class="category-form__field-error">{{ 'admin.categories.nameRequired' | translate }}</span>
          }
        </label>

        <label class="category-form__field">
          <span>{{ 'admin.categories.nameEn' | translate }}</span>
          <input type="text" formControlName="nameEn" />
          @if (fieldErrors()['nameEn']) {
            <span class="category-form__field-error">{{ fieldErrors()['nameEn'] }}</span>
          } @else if (form.controls.nameEn.touched && form.controls.nameEn.invalid) {
            <span class="category-form__field-error">{{ 'admin.categories.nameRequired' | translate }}</span>
          }
        </label>

        <label class="category-form__field">
          <span>{{ 'admin.categories.descriptionAr' | translate }}</span>
          <textarea formControlName="descriptionAr" dir="rtl"></textarea>
        </label>

        <label class="category-form__field">
          <span>{{ 'admin.categories.descriptionEn' | translate }}</span>
          <textarea formControlName="descriptionEn"></textarea>
        </label>

        @if (errorKey()) {
          <p class="category-form__error" role="alert">{{ errorKey()! | translate }}</p>
        }
        @if (saveSuccess()) {
          <p class="category-form__success">{{ 'admin.common.saved' | translate }}</p>
        }

        <button type="submit" [disabled]="saving()">
          {{ (saving() ? 'admin.common.saving' : 'admin.common.save') | translate }}
        </button>
      </form>

      @if (categoryId()) {
        <div class="category-form__image">
          <h2>{{ 'admin.categories.image' | translate }}</h2>
          <app-image-upload-field
            [currentImageUrl]="category()?.imageUrl ?? null"
            [uploading]="imageUploading()"
            [errorMessage]="imageErrorKey() ? (imageErrorKey()! | translate) : null"
            (fileSelected)="onImageSelected($event)"
          ></app-image-upload-field>
        </div>
      }

      <a routerLink="/admin/categories">{{ 'admin.common.backToList' | translate }}</a>
    </section>
  }
}
```

`frontend/src/app/features/admin/categories/category-form/category-form.scss`:
```scss
.category-form form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: 32rem;
  margin-block-end: var(--space-5);
}

.category-form__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: 0.9rem;

  input,
  textarea {
    padding: var(--space-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font: inherit;

    &:focus-visible {
      outline: 2px solid var(--color-teal);
      outline-offset: 2px;
    }
  }

  textarea {
    min-height: 5rem;
    resize: vertical;
  }
}

.category-form__field-error,
.category-form__error {
  color: var(--color-orange);
  font-size: 0.85rem;
}

.category-form__success {
  color: var(--color-teal);
  font-size: 0.9rem;
}

.category-form form button {
  align-self: start;
  padding: var(--space-2) var(--space-4);
  border: none;
  border-radius: var(--radius-sm);
  background-color: var(--color-teal);
  color: var(--color-white);
  font-weight: 600;
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.category-form__image {
  margin-block-end: var(--space-5);

  h2 {
    font-size: 1rem;
  }
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/admin/categories/category-form/category-form.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { CategoryForm } from './category-form';
import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const existing: CategoryAdmin = {
  id: 'c1',
  nameAr: 'أ',
  nameEn: 'A',
  descriptionAr: null,
  descriptionEn: 'Desc',
  imageUrl: null,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CategoryForm', () => {
  let httpMock: HttpTestingController;

  async function setup(categoryId: string | null): Promise<ComponentFixture<CategoryForm>> {
    await TestBed.configureTestingModule({
      imports: [CategoryForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(categoryId ? { categoryId } : {}) } },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(CategoryForm);
    fixture.detectChanges();
    flushTranslations(httpMock);
    return fixture;
  }

  afterEach(() => httpMock.verify());

  it('creates a category and navigates to its edit page', async () => {
    const fixture = await setup(null);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.form.setValue({
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: '',
    });
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null });
    req.flush(existing);

    await fixture.whenStable();
    expect(navigateSpy).toHaveBeenCalledWith(['/admin/categories', 'c1', 'edit']);
  });

  it('loads an existing category and patches the form', async () => {
    const fixture = await setup('c1');

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush(existing);

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: 'Desc',
    });
    expect((fixture.nativeElement as HTMLElement).querySelector('app-image-upload-field')).toBeTruthy();
  });

  it('renders backend field-validation errors', async () => {
    const fixture = await setup(null);

    fixture.componentInstance.form.setValue({
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: '',
    });
    fixture.componentInstance.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        fieldErrors: [{ field: 'nameEn', message: 'nameEn must not exceed 200 characters' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'nameEn must not exceed 200 characters',
    );
  });

  it('uploads an image for an existing category', async () => {
    const fixture = await setup('c1');
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/c1`).flush(existing);
    await fixture.whenStable();
    fixture.detectChanges();

    const file = new File(['x'], 'photo.jpg');
    fixture.componentInstance.onImageSelected(file);

    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/categories/c1/image`)
      .flush({ ...existing, imageUrl: 'https://example.com/new.jpg' });

    await fixture.whenStable();
    expect(fixture.componentInstance.category()?.imageUrl).toBe('https://example.com/new.jpg');
  });
});
```

- [ ] **Step 4: Wire the routes**

In `frontend/src/app/app.routes.ts`, import `CategoryForm` and add these two entries to the `admin` route's `children` array, alongside the `''` and `'categories'` entries already there:
```typescript
{ path: 'categories/new', component: CategoryForm, title: 'New Category | SHAMS Printing' },
{ path: 'categories/:categoryId/edit', component: CategoryForm, title: 'Edit Category | SHAMS Printing' },
```

- [ ] **Step 5: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` → `"categories"` object (alongside the keys Task 9 added):
```json
"editTitle": "Edit Category",
"addTitle": "Add Category",
"nameAr": "Name (Arabic)",
"nameEn": "Name (English)",
"descriptionAr": "Description (Arabic)",
"descriptionEn": "Description (English)",
"nameRequired": "This name is required.",
"image": "Category Image",
"notFound": "This category could not be found."
```

Add `"save": "Save", "saving": "Saving...", "saved": "Saved.", "backToList": "Back to list"` to `frontend/public/i18n/en.json`'s `"admin"` → `"common"` object.

Add to `frontend/public/i18n/ar.json`'s `"admin"` → `"categories"` object:
```json
"editTitle": "تعديل الفئة",
"addTitle": "إضافة فئة",
"nameAr": "الاسم (عربي)",
"nameEn": "الاسم (إنجليزي)",
"descriptionAr": "الوصف (عربي)",
"descriptionEn": "الوصف (إنجليزي)",
"nameRequired": "هذا الاسم مطلوب.",
"image": "صورة الفئة",
"notFound": "تعذر العثور على هذه الفئة."
```

Add `"save": "حفظ", "saving": "جارٍ الحفظ...", "saved": "تم الحفظ.", "backToList": "العودة إلى القائمة"` to `frontend/public/i18n/ar.json`'s `"admin"` → `"common"` object.

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests (109) pass plus 4 new ones.

- [ ] **Step 7: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/app/features/admin/categories/category-form frontend/src/app/app.routes.ts frontend/public/i18n
git commit -m "feat(frontend): add admin category create/edit form"
```

---

### Task 11: Product list page

**Files:**
- Create: `frontend/src/app/features/admin/products/product-list/product-list.ts`
- Create: `frontend/src/app/features/admin/products/product-list/product-list.html`
- Create: `frontend/src/app/features/admin/products/product-list/product-list.scss`
- Create: `frontend/src/app/features/admin/products/product-list/product-list.spec.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `ProductAdminService` (Task 3), `ConfirmDialog` (Task 4), `LoadingIndicator`/`ErrorState`/`EmptyState`/`LocalizedTextPipe` (Phase 3), the `admin.common.active`/`inactive`/`moveUp`/`moveDown`/`edit`/`delete` keys (Task 9).
- Produces: `ProductList`, routed at `/admin/products`.
- The category filter dropdown's options are derived from the already-loaded products' own `categoryId`/`categoryNameEn` fields — no second HTTP call. `ProductAdminDto` only exposes `categoryNameEn` (verified against the real backend DTO in Task 1's brief), not an Arabic category name, so the category column shows `categoryNameEn` as-is regardless of the admin UI's current language — this is a backend contract limitation, not an oversight. Reorder swaps adjacent items **within the currently filtered view**, matching the Task 9 adjacent-swap pattern.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/products/product-list/product-list.ts`:
```typescript
import { Component, DestroyRef, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductAdmin } from '../../../../core/models/admin/product-admin.model';
import { ProductAdminService } from '../../../../core/services/admin/product-admin.service';
import { LanguageService } from '../../../../core/services/language.service';
import { LoadingIndicator } from '../../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../../shared/ui/error-state/error-state';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';
import { ConfirmDialog } from '../../../../shared/admin/confirm-dialog/confirm-dialog';

type ProductListStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-product-list',
  imports: [
    RouterLink,
    TranslatePipe,
    LoadingIndicator,
    ErrorState,
    EmptyState,
    LocalizedTextPipe,
    ConfirmDialog,
  ],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList {
  readonly status = signal<ProductListStatus>('loading');
  readonly products = signal<ProductAdmin[]>([]);
  readonly actionErrorKey = signal<string | null>(null);
  readonly categoryFilter = signal<string>('all');

  readonly categoryOptions = computed(() => {
    const seen = new Map<string, string>();
    for (const product of this.products()) {
      if (!seen.has(product.categoryId)) {
        seen.set(product.categoryId, product.categoryNameEn);
      }
    }
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  });

  readonly filteredProducts = computed(() => {
    const filter = this.categoryFilter();
    const all = this.products();
    return filter === 'all' ? all : all.filter((p) => p.categoryId === filter);
  });

  private pendingDeleteId: string | null = null;

  constructor(
    private readonly productService: ProductAdminService,
    destroyRef: DestroyRef,
    readonly languageService: LanguageService,
  ) {
    this.productService
      .listAdmin()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (products) => {
          this.products.set(products);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }

  setCategoryFilter(categoryId: string): void {
    this.categoryFilter.set(categoryId);
  }

  toggleStatus(product: ProductAdmin): void {
    this.actionErrorKey.set(null);
    this.productService.setStatus(product.id, !product.isActive).subscribe({
      next: (updated) => this.replaceProduct(updated),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }

  toggleFeatured(product: ProductAdmin): void {
    this.actionErrorKey.set(null);
    this.productService.setFeatured(product.id, !product.isFeatured).subscribe({
      next: (updated) => this.replaceProduct(updated),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }

  moveUp(product: ProductAdmin): void {
    this.swap(product, -1);
  }

  moveDown(product: ProductAdmin): void {
    this.swap(product, 1);
  }

  confirmDelete(id: string): void {
    this.pendingDeleteId = id;
  }

  deleteConfirmed(): void {
    const id = this.pendingDeleteId;
    if (!id) {
      return;
    }
    this.actionErrorKey.set(null);
    this.productService.delete(id).subscribe({
      next: () => this.products.update((list) => list.filter((p) => p.id !== id)),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }

  private swap(product: ProductAdmin, direction: 1 | -1): void {
    const visible = this.filteredProducts();
    const index = visible.findIndex((p) => p.id === product.id);
    const neighborIndex = index + direction;
    if (neighborIndex < 0 || neighborIndex >= visible.length) {
      return;
    }
    const neighbor = visible[neighborIndex];

    this.actionErrorKey.set(null);
    this.productService
      .reorder([
        { id: product.id, displayOrder: neighbor.displayOrder },
        { id: neighbor.id, displayOrder: product.displayOrder },
      ])
      .subscribe({
        next: () => {
          this.products.update((list) =>
            list
              .map((p) => {
                if (p.id === product.id) {
                  return { ...p, displayOrder: neighbor.displayOrder };
                }
                if (p.id === neighbor.id) {
                  return { ...p, displayOrder: product.displayOrder };
                }
                return p;
              })
              .sort((a, b) => a.displayOrder - b.displayOrder),
          );
        },
        error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
      });
  }

  private replaceProduct(updated: ProductAdmin): void {
    this.products.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/products/product-list/product-list.html`:
```html
@switch (status()) {
  @case ('loading') {
    <app-loading-indicator></app-loading-indicator>
  }
  @case ('error') {
    <app-error-state></app-error-state>
  }
  @case ('ready') {
    <section class="product-list">
      <div class="product-list__header">
        <h1>{{ 'admin.products.title' | translate }}</h1>
        <a routerLink="/admin/products/new" class="product-list__add">{{ 'admin.products.add' | translate }}</a>
      </div>

      @if (categoryOptions().length > 0) {
        <label class="product-list__filter">
          <span>{{ 'admin.products.filterByCategory' | translate }}</span>
          <select [value]="categoryFilter()" (change)="setCategoryFilter($any($event.target).value)">
            <option value="all">{{ 'admin.products.allCategories' | translate }}</option>
            @for (option of categoryOptions(); track option.id) {
              <option [value]="option.id">{{ option.name }}</option>
            }
          </select>
        </label>
      }

      @if (actionErrorKey()) {
        <p class="product-list__error" role="alert">{{ actionErrorKey()! | translate }}</p>
      }

      @if (filteredProducts().length === 0) {
        <app-empty-state [message]="'admin.products.empty' | translate"></app-empty-state>
      } @else {
        <table class="product-list__table">
          <thead>
            <tr>
              <th>{{ 'admin.products.columnName' | translate }}</th>
              <th>{{ 'admin.products.columnCategory' | translate }}</th>
              <th>{{ 'admin.products.columnStatus' | translate }}</th>
              <th>{{ 'admin.products.columnFeatured' | translate }}</th>
              <th>{{ 'admin.products.columnActions' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (product of filteredProducts(); track product.id; let i = $index) {
              <tr>
                <td>
                  {{ product.nameAr | localized: product.nameEn : languageService.currentLanguage() }}
                </td>
                <td>{{ product.categoryNameEn }}</td>
                <td>
                  <button type="button" (click)="toggleStatus(product)">
                    {{ (product.isActive ? 'admin.common.active' : 'admin.common.inactive') | translate }}
                  </button>
                </td>
                <td>
                  <button type="button" (click)="toggleFeatured(product)">
                    {{
                      (product.isFeatured ? 'admin.products.featuredYes' : 'admin.products.featuredNo')
                        | translate
                    }}
                  </button>
                </td>
                <td class="product-list__actions">
                  <button
                    type="button"
                    [disabled]="i === 0"
                    (click)="moveUp(product)"
                    [attr.aria-label]="'admin.common.moveUp' | translate"
                  >
                    &#9650;
                  </button>
                  <button
                    type="button"
                    [disabled]="i === filteredProducts().length - 1"
                    (click)="moveDown(product)"
                    [attr.aria-label]="'admin.common.moveDown' | translate"
                  >
                    &#9660;
                  </button>
                  <a [routerLink]="['/admin/products', product.id, 'edit']">
                    {{ 'admin.common.edit' | translate }}
                  </a>
                  <button type="button" (click)="confirmDelete(product.id); deleteDialog.open()">
                    {{ 'admin.common.delete' | translate }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>
  }
}

<app-confirm-dialog
  #deleteDialog
  [message]="'admin.products.deleteConfirm' | translate"
  (confirmed)="deleteConfirmed()"
></app-confirm-dialog>
```

`frontend/src/app/features/admin/products/product-list/product-list.scss`:
```scss
.product-list__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-block-end: var(--space-4);

  h1 {
    margin: 0;
  }
}

.product-list__add {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-teal);
  color: var(--color-white);
  text-decoration: none;
  font-weight: 600;
}

.product-list__filter {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-block-end: var(--space-4);
  font-size: 0.9rem;

  select {
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font: inherit;
  }
}

.product-list__error {
  color: var(--color-orange);
  margin-block-end: var(--space-3);
}

.product-list__table {
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    text-align: start;
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--color-border);
  }
}

.product-list__actions {
  display: flex;
  gap: var(--space-2);
  align-items: center;

  button,
  a {
    font: inherit;
    cursor: pointer;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background-color: var(--color-surface);
    color: var(--color-text);
    padding: var(--space-1) var(--space-2);
    text-decoration: none;

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    &:focus-visible {
      outline: 2px solid var(--color-teal);
      outline-offset: 2px;
    }
  }
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/admin/products/product-list/product-list.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { ProductList } from './product-list';
import { ProductAdmin } from '../../../../core/models/admin/product-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

function makeProduct(overrides: Partial<ProductAdmin>): ProductAdmin {
  return {
    id: 'p1',
    categoryId: 'c1',
    categoryNameEn: 'Banners',
    nameAr: 'أ',
    nameEn: 'A',
    descriptionAr: null,
    descriptionEn: null,
    isFeatured: false,
    isActive: true,
    displayOrder: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    images: [],
    ...overrides,
  };
}

describe('ProductList', () => {
  let fixture: ComponentFixture<ProductList>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // vi.fn()'s Mock type includes a construct signature not structurally assignable to
    // HTMLDialogElement's plain-method prototype members under this project's TS/vitest
    // versions — cast through `unknown`, as established in Task 4. Runtime behavior (the
    // spy still intercepts the real call) is unaffected.
    HTMLDialogElement.prototype.showModal = vi.fn() as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn() as unknown as (returnValue?: string) => void;
  });

  async function setup(products: ProductAdmin[]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ProductList],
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
    fixture = TestBed.createComponent(ProductList);
    fixture.detectChanges();
    flushTranslations(httpMock);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`).flush(products);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => httpMock.verify());

  it('renders a row per product', async () => {
    await setup([makeProduct({ id: 'p1' }), makeProduct({ id: 'p2', categoryId: 'c2', categoryNameEn: 'Cards' })]);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr').length).toBe(2);
  });

  it('shows an empty state when there are no products', async () => {
    await setup([]);
    expect((fixture.nativeElement as HTMLElement).querySelector('.empty-state')).toBeTruthy();
  });

  it('filters rows by category', async () => {
    await setup([
      makeProduct({ id: 'p1', categoryId: 'c1', categoryNameEn: 'Banners' }),
      makeProduct({ id: 'p2', categoryId: 'c2', categoryNameEn: 'Cards' }),
    ]);

    fixture.componentInstance.setCategoryFilter('c2');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr').length).toBe(1);
    expect(fixture.componentInstance.filteredProducts()[0].id).toBe('p2');
  });

  it('toggles a product status', async () => {
    await setup([makeProduct({ id: 'p1', isActive: true })]);

    const toggleButton = (fixture.nativeElement as HTMLElement).querySelector(
      'tbody tr td:nth-child(3) button',
    ) as HTMLButtonElement;
    toggleButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/status`);
    expect(req.request.body).toEqual({ isActive: false });
    req.flush(makeProduct({ id: 'p1', isActive: false }));

    await fixture.whenStable();
    expect(fixture.componentInstance.products()[0].isActive).toBe(false);
  });

  it('toggles a product featured flag', async () => {
    await setup([makeProduct({ id: 'p1', isFeatured: false })]);

    const toggleButton = (fixture.nativeElement as HTMLElement).querySelector(
      'tbody tr td:nth-child(4) button',
    ) as HTMLButtonElement;
    toggleButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/featured`);
    expect(req.request.body).toEqual({ isFeatured: true });
    req.flush(makeProduct({ id: 'p1', isFeatured: true }));

    await fixture.whenStable();
    expect(fixture.componentInstance.products()[0].isFeatured).toBe(true);
  });

  it('swaps display order when moving the first row down', async () => {
    await setup([
      makeProduct({ id: 'p1', displayOrder: 0 }),
      makeProduct({ id: 'p2', displayOrder: 1 }),
    ]);

    const actionButtons = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.product-list__actions button',
    );
    (actionButtons[1] as HTMLButtonElement).click(); // row 0's second button = move down

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/reorder`);
    expect(req.request.body).toEqual({
      items: [
        { id: 'p1', displayOrder: 1 },
        { id: 'p2', displayOrder: 0 },
      ],
    });
    req.flush(null);

    await fixture.whenStable();
    expect(fixture.componentInstance.products().map((p) => p.id)).toEqual(['p2', 'p1']);
  });

  it('deletes a product after confirmation', async () => {
    await setup([makeProduct({ id: 'p1' })]);

    fixture.componentInstance.confirmDelete('p1');
    fixture.componentInstance.deleteConfirmed();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`).flush(null);

    await fixture.whenStable();
    expect(fixture.componentInstance.products().length).toBe(0);
  });
});
```

- [ ] **Step 4: Wire the route**

In `frontend/src/app/app.routes.ts`, import `ProductList` and add `{ path: 'products', component: ProductList, title: 'Manage Products | SHAMS Printing' }` to the `admin` route's `children` array.

- [ ] **Step 5: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` object:
```json
"products": {
  "title": "Products",
  "add": "Add Product",
  "filterByCategory": "Filter by category",
  "allCategories": "All categories",
  "empty": "No products yet. Add your first one.",
  "columnName": "Name",
  "columnCategory": "Category",
  "columnStatus": "Status",
  "columnFeatured": "Featured",
  "columnActions": "Actions",
  "featuredYes": "Featured",
  "featuredNo": "Not featured",
  "deleteConfirm": "Delete this product? This also removes its images and cannot be undone."
}
```

Add to `frontend/public/i18n/ar.json`'s `"admin"` object:
```json
"products": {
  "title": "المنتجات",
  "add": "إضافة منتج",
  "filterByCategory": "تصفية حسب الفئة",
  "allCategories": "جميع الفئات",
  "empty": "لا توجد منتجات حتى الآن. أضف الأول.",
  "columnName": "الاسم",
  "columnCategory": "الفئة",
  "columnStatus": "الحالة",
  "columnFeatured": "مميز",
  "columnActions": "الإجراءات",
  "featuredYes": "مميز",
  "featuredNo": "غير مميز",
  "deleteConfirm": "حذف هذا المنتج؟ سيؤدي ذلك أيضًا إلى إزالة صوره ولا يمكن التراجع عن هذا الإجراء."
}
```

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests (113) pass plus 7 new ones.

- [ ] **Step 7: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/app/features/admin/products/product-list frontend/src/app/app.routes.ts frontend/public/i18n
git commit -m "feat(frontend): add admin product list page"
```

---

### Task 12: Product create/edit form

**Files:**
- Create: `frontend/src/app/features/admin/products/product-form/product-form.ts`
- Create: `frontend/src/app/features/admin/products/product-form/product-form.html`
- Create: `frontend/src/app/features/admin/products/product-form/product-form.scss`
- Create: `frontend/src/app/features/admin/products/product-form/product-form.spec.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `ProductAdminService`/`CategoryAdminService` (Task 3), `ApiError` (Task 1), the `admin.categories.descriptionAr`/`descriptionEn` and `admin.common.save`/`saving`/`saved`/`backToList`/`unexpectedError` keys (Tasks 9-10).
- Produces: `ProductForm`, routed at both `/admin/products/new` and `/admin/products/:productId/edit` — same create/edit branching pattern as `CategoryForm`. **Does not yet import `ProductImageManager`** — Task 13 adds that import and the corresponding template block as a modification to this task's files, since the image manager component doesn't exist until Task 13.
- On create success, navigates to the edit route for the new product's id, matching `CategoryForm`'s pattern.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/products/product-form/product-form.ts`:
```typescript
import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';

import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';
import { CategoryAdminService } from '../../../../core/services/admin/category-admin.service';
import { ProductAdmin, ProductUpsertPayload } from '../../../../core/models/admin/product-admin.model';
import { ProductAdminService } from '../../../../core/services/admin/product-admin.service';
import { ApiError } from '../../../../core/models/api-error.model';
import { LoadingIndicator } from '../../../../shared/ui/loading-indicator/loading-indicator';

type ProductFormStatus = 'loading' | 'ready' | 'notFound';

type ProductFormGroup = FormGroup<{
  categoryId: FormControl<string>;
  nameAr: FormControl<string>;
  nameEn: FormControl<string>;
  descriptionAr: FormControl<string>;
  descriptionEn: FormControl<string>;
}>;

@Component({
  selector: 'app-product-form',
  imports: [RouterLink, ReactiveFormsModule, TranslatePipe, LoadingIndicator],
  templateUrl: './product-form.html',
  styleUrl: './product-form.scss',
})
export class ProductForm {
  // Built in the constructor body (not as a field initializer): with `target: ES2022`,
  // field initializers run under `useDefineForClassFields` semantics, which execute in
  // declaration order *before* the constructor body assigns parameter properties. A
  // field initializer referencing `this.formBuilder` here would read it before it's set,
  // triggering TS2729 ("used before its initialization") — the same issue Task 6 hit.
  readonly form: ProductFormGroup;

  readonly productId = signal<string | null>(null);
  readonly status = signal<ProductFormStatus>('loading');
  readonly product = signal<ProductAdmin | null>(null);
  readonly categories = signal<CategoryAdmin[]>([]);
  readonly saving = signal(false);
  readonly saveSuccess = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly productService: ProductAdminService,
    private readonly categoryService: CategoryAdminService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    destroyRef: DestroyRef,
  ) {
    this.form = this.formBuilder.nonNullable.group({
      categoryId: ['', Validators.required],
      nameAr: ['', Validators.required],
      nameEn: ['', Validators.required],
      descriptionAr: [''],
      descriptionEn: [''],
    });

    const id = this.route.snapshot.paramMap.get('productId');
    this.productId.set(id);

    forkJoin({
      categories: this.categoryService.listAdmin(),
      product: id ? this.productService.getAdmin(id) : of(null),
    })
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: ({ categories, product }) => {
          this.categories.set(categories);
          if (product) {
            this.product.set(product);
            this.form.setValue({
              categoryId: product.categoryId,
              nameAr: product.nameAr,
              nameEn: product.nameEn,
              descriptionAr: product.descriptionAr ?? '',
              descriptionEn: product.descriptionEn ?? '',
            });
          }
          this.status.set('ready');
        },
        error: (err) => this.status.set(err?.status === 404 ? 'notFound' : 'ready'),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.saveSuccess.set(false);
    this.errorKey.set(null);
    this.fieldErrors.set({});

    const raw = this.form.getRawValue();
    const payload: ProductUpsertPayload = {
      categoryId: raw.categoryId,
      nameAr: raw.nameAr,
      nameEn: raw.nameEn,
      descriptionAr: raw.descriptionAr || null,
      descriptionEn: raw.descriptionEn || null,
    };

    const id = this.productId();
    const request = id ? this.productService.update(id, payload) : this.productService.create(payload);

    request.subscribe({
      next: (product) => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        if (!id) {
          this.router.navigate(['/admin/products', product.id, 'edit']);
        } else {
          this.product.set(product);
        }
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  private handleSaveError(err: unknown): void {
    this.saving.set(false);
    const apiError = (err as { error?: ApiError })?.error;
    if (apiError?.code === 'VALIDATION_FAILED') {
      const map: Record<string, string> = {};
      for (const fieldError of apiError.fieldErrors) {
        map[fieldError.field] = fieldError.message;
      }
      this.fieldErrors.set(map);
      return;
    }
    this.errorKey.set('admin.common.unexpectedError');
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/products/product-form/product-form.html`:
```html
@switch (status()) {
  @case ('loading') {
    <app-loading-indicator></app-loading-indicator>
  }
  @case ('notFound') {
    <p role="alert">{{ 'admin.products.notFound' | translate }}</p>
  }
  @case ('ready') {
    <section class="product-form">
      <h1>{{ (productId() ? 'admin.products.editTitle' : 'admin.products.addTitle') | translate }}</h1>

      <form [formGroup]="form" (ngSubmit)="submit()">
        <label class="product-form__field">
          <span>{{ 'admin.products.category' | translate }}</span>
          <select formControlName="categoryId">
            <option value="" disabled>{{ 'admin.products.selectCategory' | translate }}</option>
            @for (category of categories(); track category.id) {
              <option [value]="category.id">{{ category.nameEn }}</option>
            }
          </select>
          @if (fieldErrors()['categoryId']) {
            <span class="product-form__field-error">{{ fieldErrors()['categoryId'] }}</span>
          } @else if (form.controls.categoryId.touched && form.controls.categoryId.invalid) {
            <span class="product-form__field-error">{{ 'admin.products.categoryRequired' | translate }}</span>
          }
        </label>

        <label class="product-form__field">
          <span>{{ 'admin.products.nameAr' | translate }}</span>
          <input type="text" formControlName="nameAr" dir="rtl" />
          @if (fieldErrors()['nameAr']) {
            <span class="product-form__field-error">{{ fieldErrors()['nameAr'] }}</span>
          } @else if (form.controls.nameAr.touched && form.controls.nameAr.invalid) {
            <span class="product-form__field-error">{{ 'admin.products.nameRequired' | translate }}</span>
          }
        </label>

        <label class="product-form__field">
          <span>{{ 'admin.products.nameEn' | translate }}</span>
          <input type="text" formControlName="nameEn" />
          @if (fieldErrors()['nameEn']) {
            <span class="product-form__field-error">{{ fieldErrors()['nameEn'] }}</span>
          } @else if (form.controls.nameEn.touched && form.controls.nameEn.invalid) {
            <span class="product-form__field-error">{{ 'admin.products.nameRequired' | translate }}</span>
          }
        </label>

        <label class="product-form__field">
          <span>{{ 'admin.categories.descriptionAr' | translate }}</span>
          <textarea formControlName="descriptionAr" dir="rtl"></textarea>
        </label>

        <label class="product-form__field">
          <span>{{ 'admin.categories.descriptionEn' | translate }}</span>
          <textarea formControlName="descriptionEn"></textarea>
        </label>

        @if (errorKey()) {
          <p class="product-form__error" role="alert">{{ errorKey()! | translate }}</p>
        }
        @if (saveSuccess()) {
          <p class="product-form__success">{{ 'admin.common.saved' | translate }}</p>
        }

        <button type="submit" [disabled]="saving()">
          {{ (saving() ? 'admin.common.saving' : 'admin.common.save') | translate }}
        </button>
      </form>

      <a routerLink="/admin/products">{{ 'admin.common.backToList' | translate }}</a>
    </section>
  }
}
```

`frontend/src/app/features/admin/products/product-form/product-form.scss`:
```scss
.product-form form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: 32rem;
  margin-block-end: var(--space-5);
}

.product-form__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: 0.9rem;

  input,
  select,
  textarea {
    padding: var(--space-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font: inherit;

    &:focus-visible {
      outline: 2px solid var(--color-teal);
      outline-offset: 2px;
    }
  }

  textarea {
    min-height: 5rem;
    resize: vertical;
  }
}

.product-form__field-error,
.product-form__error {
  color: var(--color-orange);
  font-size: 0.85rem;
}

.product-form__success {
  color: var(--color-teal);
  font-size: 0.9rem;
}

.product-form form button {
  align-self: start;
  padding: var(--space-2) var(--space-4);
  border: none;
  border-radius: var(--radius-sm);
  background-color: var(--color-teal);
  color: var(--color-white);
  font-weight: 600;
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/admin/products/product-form/product-form.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { ProductForm } from './product-form';
import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';
import { ProductAdmin } from '../../../../core/models/admin/product-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const category: CategoryAdmin = {
  id: 'c1',
  nameAr: 'أ',
  nameEn: 'Banners',
  descriptionAr: null,
  descriptionEn: null,
  imageUrl: null,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const existingProduct: ProductAdmin = {
  id: 'p1',
  categoryId: 'c1',
  categoryNameEn: 'Banners',
  nameAr: 'أ',
  nameEn: 'A',
  descriptionAr: null,
  descriptionEn: 'Desc',
  isFeatured: false,
  isActive: true,
  displayOrder: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  images: [],
};

describe('ProductForm', () => {
  let httpMock: HttpTestingController;

  async function setup(productId: string | null): Promise<ComponentFixture<ProductForm>> {
    await TestBed.configureTestingModule({
      imports: [ProductForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(productId ? { productId } : {}) } },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductForm);
    fixture.detectChanges();
    flushTranslations(httpMock);
    return fixture;
  }

  afterEach(() => httpMock.verify());

  it('loads categories and creates a new product', async () => {
    const fixture = await setup(null);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush([category]);
    await fixture.whenStable();
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.form.setValue({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: '',
    });
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`);
    expect(req.request.body).toEqual({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: null,
      descriptionEn: null,
    });
    req.flush(existingProduct);

    await fixture.whenStable();
    expect(navigateSpy).toHaveBeenCalledWith(['/admin/products', 'p1', 'edit']);
  });

  it('loads an existing product and patches the form', async () => {
    const fixture = await setup('p1');
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush([category]);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1`).flush(existingProduct);

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: 'Desc',
    });
  });

  it('renders backend field-validation errors', async () => {
    const fixture = await setup(null);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories`).flush([category]);
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.componentInstance.form.setValue({
      categoryId: 'c1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: '',
      descriptionEn: '',
    });
    fixture.componentInstance.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`).flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        fieldErrors: [{ field: 'nameEn', message: 'nameEn must not exceed 200 characters' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'nameEn must not exceed 200 characters',
    );
  });
});
```

- [ ] **Step 4: Wire the routes**

In `frontend/src/app/app.routes.ts`, import `ProductForm` and add these two entries to the `admin` route's `children` array:
```typescript
{ path: 'products/new', component: ProductForm, title: 'New Product | SHAMS Printing' },
{ path: 'products/:productId/edit', component: ProductForm, title: 'Edit Product | SHAMS Printing' },
```

- [ ] **Step 5: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` → `"products"` object (alongside the keys Task 11 added):
```json
"editTitle": "Edit Product",
"addTitle": "Add Product",
"category": "Category",
"selectCategory": "Select a category",
"categoryRequired": "Please select a category.",
"nameAr": "Name (Arabic)",
"nameEn": "Name (English)",
"nameRequired": "This name is required.",
"notFound": "This product could not be found."
```

Add to `frontend/public/i18n/ar.json`'s `"admin"` → `"products"` object:
```json
"editTitle": "تعديل المنتج",
"addTitle": "إضافة منتج",
"category": "الفئة",
"selectCategory": "اختر فئة",
"categoryRequired": "يرجى اختيار فئة.",
"nameAr": "الاسم (عربي)",
"nameEn": "الاسم (إنجليزي)",
"nameRequired": "هذا الاسم مطلوب.",
"notFound": "تعذر العثور على هذا المنتج."
```

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests (120) pass plus 3 new ones.

- [ ] **Step 7: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/app/features/admin/products/product-form frontend/src/app/app.routes.ts frontend/public/i18n
git commit -m "feat(frontend): add admin product create/edit form"
```

---

### Task 13: Product image manager (embedded in the product form)

**Files:**
- Create: `frontend/src/app/features/admin/products/product-image-manager/product-image-manager.ts`
- Create: `frontend/src/app/features/admin/products/product-image-manager/product-image-manager.html`
- Create: `frontend/src/app/features/admin/products/product-image-manager/product-image-manager.scss`
- Create: `frontend/src/app/features/admin/products/product-image-manager/product-image-manager.spec.ts`
- Modify: `frontend/src/app/features/admin/products/product-form/product-form.ts`
- Modify: `frontend/src/app/features/admin/products/product-form/product-form.html`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `ProductAdminService` (Task 3), `ConfirmDialog` (Task 4), `ProductImageAdmin` (Task 1).
- Produces: `ProductImageManager` (`productId: string` required input, `images: ProductImageAdmin[]` required input, `imagesChanged: ProductImageAdmin[]` output). Only rendered on `ProductForm`'s edit mode (an image needs an existing product id to attach to) — this task wires it into `product-form.html`/`.ts` as a modification.
- Multi-file upload uses a native `<input type="file" multiple>` (no new dependency). Reorder is the same adjacent-swap pattern as Tasks 9 and 11.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/products/product-image-manager/product-image-manager.ts`:
```typescript
import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductImageAdmin } from '../../../../core/models/admin/product-admin.model';
import { ProductAdminService } from '../../../../core/services/admin/product-admin.service';
import { ConfirmDialog } from '../../../../shared/admin/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-product-image-manager',
  imports: [TranslatePipe, ConfirmDialog],
  templateUrl: './product-image-manager.html',
  styleUrl: './product-image-manager.scss',
})
export class ProductImageManager {
  readonly productId = input.required<string>();
  readonly images = input.required<ProductImageAdmin[]>();

  readonly imagesChanged = output<ProductImageAdmin[]>();

  readonly uploading = signal(false);
  readonly errorKey = signal<string | null>(null);

  private pendingDeleteId: string | null = null;

  constructor(private readonly productService: ProductAdminService) {}

  onFilesSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const files = target.files ? Array.from(target.files) : [];
    target.value = '';
    if (files.length === 0) {
      return;
    }
    this.uploading.set(true);
    this.errorKey.set(null);
    this.productService.uploadImages(this.productId(), files).subscribe({
      next: (images) => {
        this.uploading.set(false);
        this.imagesChanged.emit(images);
      },
      error: () => {
        this.uploading.set(false);
        this.errorKey.set('admin.common.unexpectedError');
      },
    });
  }

  setMain(imageId: string): void {
    this.errorKey.set(null);
    this.productService.setMainImage(this.productId(), imageId).subscribe({
      next: (images) => this.imagesChanged.emit(images),
      error: () => this.errorKey.set('admin.common.unexpectedError'),
    });
  }

  moveUp(index: number): void {
    this.swap(index, index - 1);
  }

  moveDown(index: number): void {
    this.swap(index, index + 1);
  }

  confirmDelete(imageId: string): void {
    this.pendingDeleteId = imageId;
  }

  deleteConfirmed(): void {
    const imageId = this.pendingDeleteId;
    if (!imageId) {
      return;
    }
    this.errorKey.set(null);
    this.productService.deleteImage(this.productId(), imageId).subscribe({
      next: (images) => this.imagesChanged.emit(images),
      error: () => this.errorKey.set('admin.common.unexpectedError'),
    });
  }

  private swap(indexA: number, indexB: number): void {
    const list = this.images();
    if (indexB < 0 || indexB >= list.length) {
      return;
    }
    const a = list[indexA];
    const b = list[indexB];
    this.errorKey.set(null);
    this.productService
      .reorderImages(this.productId(), [
        { id: a.id, displayOrder: b.displayOrder },
        { id: b.id, displayOrder: a.displayOrder },
      ])
      .subscribe({
        next: (images) => this.imagesChanged.emit(images),
        error: () => this.errorKey.set('admin.common.unexpectedError'),
      });
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/products/product-image-manager/product-image-manager.html`:
```html
<div class="product-image-manager">
  <h2>{{ 'admin.products.images' | translate }}</h2>

  <label class="product-image-manager__upload">
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      [disabled]="uploading()"
      (change)="onFilesSelected($event)"
    />
    <span>{{ (uploading() ? 'admin.common.uploading' : 'admin.products.uploadImages') | translate }}</span>
  </label>

  @if (errorKey()) {
    <p class="product-image-manager__error" role="alert">{{ errorKey()! | translate }}</p>
  }

  @if (images().length === 0) {
    <p>{{ 'admin.products.noImages' | translate }}</p>
  } @else {
    <ul class="product-image-manager__grid">
      @for (image of images(); track image.id; let i = $index) {
        <li class="product-image-manager__item">
          <img [src]="image.imageUrl" alt="" />
          @if (image.isMain) {
            <span class="product-image-manager__main-badge">{{ 'admin.products.mainImage' | translate }}</span>
          } @else {
            <button type="button" (click)="setMain(image.id)">
              {{ 'admin.products.setMain' | translate }}
            </button>
          }
          <div class="product-image-manager__item-actions">
            <button
              type="button"
              [disabled]="i === 0"
              (click)="moveUp(i)"
              [attr.aria-label]="'admin.common.moveUp' | translate"
            >
              &#9650;
            </button>
            <button
              type="button"
              [disabled]="i === images().length - 1"
              (click)="moveDown(i)"
              [attr.aria-label]="'admin.common.moveDown' | translate"
            >
              &#9660;
            </button>
            <button type="button" (click)="confirmDelete(image.id); deleteDialog.open()">
              {{ 'admin.common.delete' | translate }}
            </button>
          </div>
        </li>
      }
    </ul>
  }
</div>

<app-confirm-dialog
  #deleteDialog
  [message]="'admin.products.deleteImageConfirm' | translate"
  (confirmed)="deleteConfirmed()"
></app-confirm-dialog>
```

`frontend/src/app/features/admin/products/product-image-manager/product-image-manager.scss`:
```scss
.product-image-manager {
  margin-block-end: var(--space-5);

  h2 {
    font-size: 1rem;
  }
}

.product-image-manager__upload {
  display: inline-flex;
  align-items: center;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 0.9rem;
  margin-block-end: var(--space-3);

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    overflow: hidden;
  }

  &:focus-within {
    outline: 2px solid var(--color-teal);
    outline-offset: 2px;
  }
}

.product-image-manager__error {
  color: var(--color-orange);
  font-size: 0.85rem;
}

.product-image-manager__grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
  gap: var(--space-3);
}

.product-image-manager__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  img {
    width: 100%;
    aspect-ratio: 4 / 3;
    object-fit: cover;
    border-radius: var(--radius-md);
  }
}

.product-image-manager__main-badge {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-teal);
  text-align: center;
}

.product-image-manager__item-actions {
  display: flex;
  gap: var(--space-1);

  button {
    flex: 1;
    font-size: 0.75rem;
    padding: var(--space-1);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background-color: var(--color-surface);
    cursor: pointer;

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/admin/products/product-image-manager/product-image-manager.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { vi } from 'vitest';

import { environment } from '../../../../../environments/environment';
import { ProductImageManager } from './product-image-manager';
import { ProductImageAdmin } from '../../../../core/models/admin/product-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const image1: ProductImageAdmin = {
  id: 'img1',
  imageUrl: 'https://example.com/a.jpg',
  isMain: true,
  displayOrder: 0,
};
const image2: ProductImageAdmin = {
  id: 'img2',
  imageUrl: 'https://example.com/b.jpg',
  isMain: false,
  displayOrder: 1,
};

describe('ProductImageManager', () => {
  let fixture: ComponentFixture<ProductImageManager>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    // vi.fn()'s Mock type includes a construct signature not structurally assignable to
    // HTMLDialogElement's plain-method prototype members under this project's TS/vitest
    // versions — cast through `unknown`, as established in Task 4. Runtime behavior (the
    // spy still intercepts the real call) is unaffected.
    HTMLDialogElement.prototype.showModal = vi.fn() as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn() as unknown as (returnValue?: string) => void;

    await TestBed.configureTestingModule({
      imports: [ProductImageManager],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductImageManager);
    fixture.componentRef.setInput('productId', 'p1');
    fixture.componentRef.setInput('images', [image1, image2]);
    fixture.detectChanges();
    flushTranslations(httpMock);
  });

  afterEach(() => httpMock.verify());

  it('renders a thumbnail per image with a main badge on the main one', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(2);
    expect(el.querySelector('.product-image-manager__main-badge')).toBeTruthy();
  });

  it('uploads selected files and emits the updated image list', async () => {
    let emitted: ProductImageAdmin[] | undefined;
    fixture.componentRef.instance.imagesChanged.subscribe((images) => (emitted = images));

    const files = [new File(['x'], 'c.jpg')];
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: files });
    input.dispatchEvent(new Event('change'));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images`);
    req.flush([
      image1,
      image2,
      { id: 'img3', imageUrl: 'https://example.com/c.jpg', isMain: false, displayOrder: 2 },
    ]);

    await fixture.whenStable();
    expect(emitted?.length).toBe(3);
  });

  it('sets a different image as main', async () => {
    let emitted: ProductImageAdmin[] | undefined;
    fixture.componentRef.instance.imagesChanged.subscribe((images) => (emitted = images));

    const setMainButton = (fixture.nativeElement as HTMLElement)
      .querySelectorAll('.product-image-manager__item')[1]
      .querySelector('button') as HTMLButtonElement;
    setMainButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/img2/main`);
    req.flush([
      { ...image1, isMain: false },
      { ...image2, isMain: true },
    ]);

    await fixture.whenStable();
    expect(emitted?.[1].isMain).toBe(true);
  });

  it('reorders images via the up/down buttons', async () => {
    let emitted: ProductImageAdmin[] | undefined;
    fixture.componentRef.instance.imagesChanged.subscribe((images) => (emitted = images));

    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('.product-image-manager__item');
    const moveDownButton = items[0].querySelectorAll(
      '.product-image-manager__item-actions button',
    )[1] as HTMLButtonElement;
    moveDownButton.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/reorder`);
    expect(req.request.body).toEqual({
      items: [
        { id: 'img1', displayOrder: 1 },
        { id: 'img2', displayOrder: 0 },
      ],
    });
    req.flush([
      { ...image2, displayOrder: 0 },
      { ...image1, displayOrder: 1 },
    ]);

    await fixture.whenStable();
    expect(emitted?.[0].id).toBe('img2');
  });

  it('deletes an image after confirmation', async () => {
    let emitted: ProductImageAdmin[] | undefined;
    fixture.componentRef.instance.imagesChanged.subscribe((images) => (emitted = images));

    fixture.componentInstance.confirmDelete('img2');
    fixture.componentInstance.deleteConfirmed();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/images/img2`).flush([image1]);

    await fixture.whenStable();
    expect(emitted?.length).toBe(1);
  });
});
```

- [ ] **Step 4: Wire it into the product form**

In `frontend/src/app/features/admin/products/product-form/product-form.ts`: add `ProductImageAdmin` to the existing `product-admin.model` import (alongside `ProductAdmin`/`ProductUpsertPayload`), import `ProductImageManager` from `'../product-image-manager/product-image-manager'`, add `ProductImageManager` to the `@Component`'s `imports` array, and add this method to the class:
```typescript
onImagesChanged(images: ProductImageAdmin[]): void {
  this.product.update((p) => (p ? { ...p, images } : p));
}
```

In `frontend/src/app/features/admin/products/product-form/product-form.html`, add this block between the `</form>` closing tag and the "back to list" link:
```html
@if (productId() && product()) {
  <app-product-image-manager
    [productId]="productId()!"
    [images]="product()!.images"
    (imagesChanged)="onImagesChanged($event)"
  ></app-product-image-manager>
}
```

- [ ] **Step 5: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` → `"products"` object:
```json
"images": "Product Images",
"uploadImages": "Upload images",
"noImages": "No images uploaded yet.",
"mainImage": "Main image",
"setMain": "Set as main",
"deleteImageConfirm": "Delete this image? This cannot be undone."
```

Add to `frontend/public/i18n/ar.json`'s `"admin"` → `"products"` object:
```json
"images": "صور المنتج",
"uploadImages": "رفع صور",
"noImages": "لم يتم رفع أي صور حتى الآن.",
"mainImage": "الصورة الرئيسية",
"setMain": "تعيين كرئيسية",
"deleteImageConfirm": "حذف هذه الصورة؟ لا يمكن التراجع عن هذا الإجراء."
```

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests (123) pass plus 5 new ones, and `ProductForm`'s existing "loads an existing product" test from Task 12 now also finds `app-product-image-manager` in the DOM.

- [ ] **Step 7: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/app/features/admin/products frontend/public/i18n
git commit -m "feat(frontend): add product image manager and wire it into the product form"
```

---

### Task 14: Our Work (featured products) page

**Files:**
- Create: `frontend/src/app/features/admin/featured/featured-products.ts`
- Create: `frontend/src/app/features/admin/featured/featured-products.html`
- Create: `frontend/src/app/features/admin/featured/featured-products.scss`
- Create: `frontend/src/app/features/admin/featured/featured-products.spec.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `ProductAdminService` (Task 3), `LoadingIndicator`/`ErrorState`/`EmptyState`/`LocalizedTextPipe` (Phase 3).
- Produces: `FeaturedProducts`, routed at `/admin/featured`. A focused view: fetches the same admin product list as Task 11, but only shows **active** products (inactive products cannot be featured per spec) with a single checkbox per row to toggle `isFeatured` — reusing the same `ProductAdminService.setFeatured` method Task 11 uses, not a separate source of truth.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/featured/featured-products.ts`:
```typescript
import { Component, DestroyRef, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductAdmin } from '../../../core/models/admin/product-admin.model';
import { ProductAdminService } from '../../../core/services/admin/product-admin.service';
import { LanguageService } from '../../../core/services/language.service';
import { LoadingIndicator } from '../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { EmptyState } from '../../../shared/ui/empty-state/empty-state';
import { LocalizedTextPipe } from '../../../shared/pipes/localized-text.pipe';

type FeaturedProductsStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-featured-products',
  imports: [TranslatePipe, LoadingIndicator, ErrorState, EmptyState, LocalizedTextPipe],
  templateUrl: './featured-products.html',
  styleUrl: './featured-products.scss',
})
export class FeaturedProducts {
  readonly status = signal<FeaturedProductsStatus>('loading');
  readonly products = signal<ProductAdmin[]>([]);
  readonly actionErrorKey = signal<string | null>(null);

  readonly activeProducts = computed(() => this.products().filter((p) => p.isActive));

  constructor(
    private readonly productService: ProductAdminService,
    destroyRef: DestroyRef,
    readonly languageService: LanguageService,
  ) {
    this.productService
      .listAdmin()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (products) => {
          this.products.set(products);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }

  toggleFeatured(product: ProductAdmin): void {
    this.actionErrorKey.set(null);
    this.productService.setFeatured(product.id, !product.isFeatured).subscribe({
      next: (updated) =>
        this.products.update((list) => list.map((p) => (p.id === updated.id ? updated : p))),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/featured/featured-products.html`:
```html
@switch (status()) {
  @case ('loading') {
    <app-loading-indicator></app-loading-indicator>
  }
  @case ('error') {
    <app-error-state></app-error-state>
  }
  @case ('ready') {
    <section class="featured-products">
      <h1>{{ 'admin.featured.title' | translate }}</h1>
      <p class="featured-products__hint">{{ 'admin.featured.hint' | translate }}</p>

      @if (actionErrorKey()) {
        <p class="featured-products__error" role="alert">{{ actionErrorKey()! | translate }}</p>
      }

      @if (activeProducts().length === 0) {
        <app-empty-state [message]="'admin.featured.empty' | translate"></app-empty-state>
      } @else {
        <ul class="featured-products__list">
          @for (product of activeProducts(); track product.id) {
            <li class="featured-products__item">
              <span>
                {{ product.nameAr | localized: product.nameEn : languageService.currentLanguage() }}
              </span>
              <span class="featured-products__category">{{ product.categoryNameEn }}</span>
              <label class="featured-products__toggle">
                <input
                  type="checkbox"
                  [checked]="product.isFeatured"
                  (change)="toggleFeatured(product)"
                />
                {{ 'admin.featured.toggleLabel' | translate }}
              </label>
            </li>
          }
        </ul>
      }
    </section>
  }
}
```

`frontend/src/app/features/admin/featured/featured-products.scss`:
```scss
.featured-products h1 {
  margin-block-end: var(--space-2);
}

.featured-products__hint {
  color: var(--color-muted);
  margin-block-end: var(--space-4);
}

.featured-products__error {
  color: var(--color-orange);
  margin-block-end: var(--space-3);
}

.featured-products__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.featured-products__item {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.featured-products__category {
  color: var(--color-muted);
  font-size: 0.85rem;
}

.featured-products__toggle {
  margin-inline-start: auto;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.9rem;
  cursor: pointer;
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/admin/featured/featured-products.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../../environments/environment';
import { FeaturedProducts } from './featured-products';
import { ProductAdmin } from '../../../core/models/admin/product-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

function makeProduct(overrides: Partial<ProductAdmin>): ProductAdmin {
  return {
    id: 'p1',
    categoryId: 'c1',
    categoryNameEn: 'Banners',
    nameAr: 'أ',
    nameEn: 'A',
    descriptionAr: null,
    descriptionEn: null,
    isFeatured: false,
    isActive: true,
    displayOrder: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    images: [],
    ...overrides,
  };
}

describe('FeaturedProducts', () => {
  let fixture: ComponentFixture<FeaturedProducts>;
  let httpMock: HttpTestingController;

  async function setup(products: ProductAdmin[]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [FeaturedProducts],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FeaturedProducts);
    fixture.detectChanges();
    flushTranslations(httpMock);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/products`).flush(products);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => httpMock.verify());

  it('only shows active products', async () => {
    await setup([makeProduct({ id: 'p1', isActive: true }), makeProduct({ id: 'p2', isActive: false })]);
    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.featured-products__item').length,
    ).toBe(1);
  });

  it('shows an empty state when there are no active products', async () => {
    await setup([makeProduct({ id: 'p1', isActive: false })]);
    expect((fixture.nativeElement as HTMLElement).querySelector('.empty-state')).toBeTruthy();
  });

  it('toggles the featured flag', async () => {
    await setup([makeProduct({ id: 'p1', isFeatured: false })]);

    const checkbox = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    checkbox.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/products/p1/featured`);
    expect(req.request.body).toEqual({ isFeatured: true });
    req.flush(makeProduct({ id: 'p1', isFeatured: true }));

    await fixture.whenStable();
    expect(fixture.componentInstance.products()[0].isFeatured).toBe(true);
  });
});
```

- [ ] **Step 4: Wire the route**

In `frontend/src/app/app.routes.ts`, import `FeaturedProducts` and add `{ path: 'featured', component: FeaturedProducts, title: 'Our Work | SHAMS Printing' }` to the `admin` route's `children` array.

- [ ] **Step 5: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` object:
```json
"featured": {
  "title": "Our Work",
  "hint": "Only active products can be featured on the homepage.",
  "empty": "No active products yet.",
  "toggleLabel": "Featured"
}
```

Add to `frontend/public/i18n/ar.json`'s `"admin"` object:
```json
"featured": {
  "title": "أعمالنا",
  "hint": "يمكن فقط تمييز المنتجات النشطة لعرضها في الصفحة الرئيسية.",
  "empty": "لا توجد منتجات نشطة حتى الآن.",
  "toggleLabel": "مميز"
}
```

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests (128) pass plus 3 new ones.

- [ ] **Step 7: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/app/features/admin/featured frontend/src/app/app.routes.ts frontend/public/i18n
git commit -m "feat(frontend): add Our Work featured products page"
```

---

### Task 15: Website Settings form

**Files:**
- Create: `frontend/src/app/features/admin/settings/site-settings-form.ts`
- Create: `frontend/src/app/features/admin/settings/site-settings-form.html`
- Create: `frontend/src/app/features/admin/settings/site-settings-form.scss`
- Create: `frontend/src/app/features/admin/settings/site-settings-form.spec.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `SiteSettingsAdminService` (Task 3), `ImageUploadField` (Task 5), `ApiError` (Task 1), the `admin.common.save`/`saving`/`saved`/`unexpectedError` keys (Tasks 6/10).
- Produces: `SiteSettingsForm`, routed at `/admin/settings` — the last route this plan adds.
- The 4 Why-Choose-Us items are a fixed-length `FormArray` (always exactly 4, matching the backend's always-exactly-4 seeded rows) — never add/remove a row. Each item's real database `id` is tracked separately from the form (in `whyChooseUsItemIds`, populated from the loaded settings) and re-attached when building the update payload, since the form itself has no id field for the admin to edit.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/admin/settings/site-settings-form.ts`:
```typescript
import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

import {
  SiteSettingsAdmin,
  SiteSettingsUpdatePayload,
  WhyChooseUsIconKey,
} from '../../../core/models/admin/site-settings-admin.model';
import { SiteSettingsAdminService } from '../../../core/services/admin/site-settings-admin.service';
import { ApiError } from '../../../core/models/api-error.model';
import { LoadingIndicator } from '../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { ImageUploadField } from '../../../shared/admin/image-upload-field/image-upload-field';

type SiteSettingsFormStatus = 'loading' | 'error' | 'ready';

const ICON_OPTIONS: WhyChooseUsIconKey[] = ['QUALITY', 'VARIETY', 'DETAIL', 'SPEED'];

type WhyChooseUsItemFormGroup = FormGroup<{
  iconKey: FormControl<WhyChooseUsIconKey>;
  titleAr: FormControl<string>;
  titleEn: FormControl<string>;
  descriptionAr: FormControl<string>;
  descriptionEn: FormControl<string>;
}>;

type SiteSettingsFormGroup = FormGroup<{
  heroHeadlineAr: FormControl<string>;
  heroHeadlineEn: FormControl<string>;
  heroSubtitleAr: FormControl<string>;
  heroSubtitleEn: FormControl<string>;
  heroCtaAr: FormControl<string>;
  heroCtaEn: FormControl<string>;
  aboutTextAr: FormControl<string>;
  aboutTextEn: FormControl<string>;
  whyTitleAr: FormControl<string>;
  whyTitleEn: FormControl<string>;
  whyChooseUsItems: FormArray<WhyChooseUsItemFormGroup>;
  footerTextAr: FormControl<string>;
  footerTextEn: FormControl<string>;
  phone: FormControl<string>;
  whatsappNumber: FormControl<string>;
  instagramUrl: FormControl<string>;
  facebookUrl: FormControl<string>;
  addressAr: FormControl<string>;
  addressEn: FormControl<string>;
  googleMapsUrl: FormControl<string>;
}>;

@Component({
  selector: 'app-site-settings-form',
  imports: [ReactiveFormsModule, TranslatePipe, LoadingIndicator, ErrorState, ImageUploadField],
  templateUrl: './site-settings-form.html',
  styleUrl: './site-settings-form.scss',
})
export class SiteSettingsForm {
  readonly iconOptions = ICON_OPTIONS;

  // Built in the constructor body (not as a field initializer): with `target: ES2022`,
  // field initializers run under `useDefineForClassFields` semantics, which execute in
  // declaration order *before* the constructor body assigns parameter properties. A
  // field initializer referencing `this.formBuilder` here would read it before it's set,
  // triggering TS2729 ("used before its initialization") — the same issue Task 6 hit.
  // `buildWhyChooseUsItemGroup()` below stays a plain method (not a field initializer) —
  // methods only run when called, so they carry no such hazard on their own; the hazard is
  // specifically the `readonly form = ...` field initializer calling it four times at
  // field-initialization time.
  readonly form: SiteSettingsFormGroup;

  readonly status = signal<SiteSettingsFormStatus>('loading');
  readonly settings = signal<SiteSettingsAdmin | null>(null);
  readonly saving = signal(false);
  readonly saveSuccess = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});
  readonly heroImageUploading = signal(false);
  readonly heroImageErrorKey = signal<string | null>(null);
  readonly aboutImageUploading = signal(false);
  readonly aboutImageErrorKey = signal<string | null>(null);

  private whyChooseUsItemIds: string[] = [];

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly siteSettingsService: SiteSettingsAdminService,
    destroyRef: DestroyRef,
  ) {
    this.form = this.formBuilder.nonNullable.group({
      heroHeadlineAr: [''],
      heroHeadlineEn: [''],
      heroSubtitleAr: [''],
      heroSubtitleEn: [''],
      heroCtaAr: [''],
      heroCtaEn: [''],
      aboutTextAr: [''],
      aboutTextEn: [''],
      whyTitleAr: [''],
      whyTitleEn: [''],
      whyChooseUsItems: this.formBuilder.array([
        this.buildWhyChooseUsItemGroup(),
        this.buildWhyChooseUsItemGroup(),
        this.buildWhyChooseUsItemGroup(),
        this.buildWhyChooseUsItemGroup(),
      ]),
      footerTextAr: [''],
      footerTextEn: [''],
      phone: ['', Validators.pattern(/^[+0-9 ()-]{6,20}$/)],
      whatsappNumber: ['', Validators.pattern(/^[+0-9 ()-]{6,20}$/)],
      instagramUrl: ['', Validators.pattern(/^https?:\/\/.+$/)],
      facebookUrl: ['', Validators.pattern(/^https?:\/\/.+$/)],
      addressAr: [''],
      addressEn: [''],
      googleMapsUrl: ['', Validators.pattern(/^https?:\/\/.+$/)],
    });

    this.siteSettingsService
      .getAdmin()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }

  get whyChooseUsItemsArray() {
    return this.form.controls.whyChooseUsItems;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.saveSuccess.set(false);
    this.errorKey.set(null);
    this.fieldErrors.set({});

    const raw = this.form.getRawValue();
    const payload: SiteSettingsUpdatePayload = {
      heroHeadlineAr: raw.heroHeadlineAr || null,
      heroHeadlineEn: raw.heroHeadlineEn || null,
      heroSubtitleAr: raw.heroSubtitleAr || null,
      heroSubtitleEn: raw.heroSubtitleEn || null,
      heroCtaAr: raw.heroCtaAr || null,
      heroCtaEn: raw.heroCtaEn || null,
      aboutTextAr: raw.aboutTextAr || null,
      aboutTextEn: raw.aboutTextEn || null,
      whyTitleAr: raw.whyTitleAr || null,
      whyTitleEn: raw.whyTitleEn || null,
      whyChooseUsItems: raw.whyChooseUsItems.map((item, index) => ({
        id: this.whyChooseUsItemIds[index],
        iconKey: item.iconKey as WhyChooseUsIconKey,
        titleAr: item.titleAr,
        titleEn: item.titleEn,
        descriptionAr: item.descriptionAr || null,
        descriptionEn: item.descriptionEn || null,
        displayOrder: index,
      })),
      footerTextAr: raw.footerTextAr || null,
      footerTextEn: raw.footerTextEn || null,
      phone: raw.phone || null,
      whatsappNumber: raw.whatsappNumber || null,
      instagramUrl: raw.instagramUrl || null,
      facebookUrl: raw.facebookUrl || null,
      addressAr: raw.addressAr || null,
      addressEn: raw.addressEn || null,
      googleMapsUrl: raw.googleMapsUrl || null,
    };

    this.siteSettingsService.update(payload).subscribe({
      next: (settings) => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        this.applySettings(settings);
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  onHeroImageSelected(file: File): void {
    this.heroImageUploading.set(true);
    this.heroImageErrorKey.set(null);
    this.siteSettingsService.uploadHeroImage(file).subscribe({
      next: (settings) => {
        this.heroImageUploading.set(false);
        this.applySettings(settings);
      },
      error: () => {
        this.heroImageUploading.set(false);
        this.heroImageErrorKey.set('admin.common.unexpectedError');
      },
    });
  }

  onAboutImageSelected(file: File): void {
    this.aboutImageUploading.set(true);
    this.aboutImageErrorKey.set(null);
    this.siteSettingsService.uploadAboutImage(file).subscribe({
      next: (settings) => {
        this.aboutImageUploading.set(false);
        this.applySettings(settings);
      },
      error: () => {
        this.aboutImageUploading.set(false);
        this.aboutImageErrorKey.set('admin.common.unexpectedError');
      },
    });
  }

  private applySettings(settings: SiteSettingsAdmin): void {
    this.settings.set(settings);
    this.whyChooseUsItemIds = settings.whyChooseUsItems.map((item) => item.id);

    this.form.patchValue({
      heroHeadlineAr: settings.heroHeadlineAr ?? '',
      heroHeadlineEn: settings.heroHeadlineEn ?? '',
      heroSubtitleAr: settings.heroSubtitleAr ?? '',
      heroSubtitleEn: settings.heroSubtitleEn ?? '',
      heroCtaAr: settings.heroCtaAr ?? '',
      heroCtaEn: settings.heroCtaEn ?? '',
      aboutTextAr: settings.aboutTextAr ?? '',
      aboutTextEn: settings.aboutTextEn ?? '',
      whyTitleAr: settings.whyTitleAr ?? '',
      whyTitleEn: settings.whyTitleEn ?? '',
      footerTextAr: settings.footerTextAr ?? '',
      footerTextEn: settings.footerTextEn ?? '',
      phone: settings.phone ?? '',
      whatsappNumber: settings.whatsappNumber ?? '',
      instagramUrl: settings.instagramUrl ?? '',
      facebookUrl: settings.facebookUrl ?? '',
      addressAr: settings.addressAr ?? '',
      addressEn: settings.addressEn ?? '',
      googleMapsUrl: settings.googleMapsUrl ?? '',
    });

    settings.whyChooseUsItems.forEach((item, index) => {
      this.whyChooseUsItemsArray.at(index)?.patchValue({
        iconKey: item.iconKey,
        titleAr: item.titleAr,
        titleEn: item.titleEn,
        descriptionAr: item.descriptionAr ?? '',
        descriptionEn: item.descriptionEn ?? '',
      });
    });
  }

  private buildWhyChooseUsItemGroup() {
    return this.formBuilder.nonNullable.group({
      iconKey: this.formBuilder.nonNullable.control<WhyChooseUsIconKey>('QUALITY', Validators.required),
      titleAr: ['', Validators.required],
      titleEn: ['', Validators.required],
      descriptionAr: [''],
      descriptionEn: [''],
    });
  }

  private handleSaveError(err: unknown): void {
    this.saving.set(false);
    const apiError = (err as { error?: ApiError })?.error;
    if (apiError?.code === 'VALIDATION_FAILED') {
      const map: Record<string, string> = {};
      for (const fieldError of apiError.fieldErrors) {
        map[fieldError.field] = fieldError.message;
      }
      this.fieldErrors.set(map);
      return;
    }
    this.errorKey.set('admin.common.unexpectedError');
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/admin/settings/site-settings-form.html`:
```html
@switch (status()) {
  @case ('loading') {
    <app-loading-indicator></app-loading-indicator>
  }
  @case ('error') {
    <app-error-state></app-error-state>
  }
  @case ('ready') {
    <section class="site-settings-form">
      <h1>{{ 'admin.settings.title' | translate }}</h1>

      <form [formGroup]="form" (ngSubmit)="submit()">
        <fieldset>
          <legend>{{ 'admin.settings.hero' | translate }}</legend>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.heroHeadlineAr' | translate }}</span>
            <input type="text" formControlName="heroHeadlineAr" dir="rtl" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.heroHeadlineEn' | translate }}</span>
            <input type="text" formControlName="heroHeadlineEn" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.heroSubtitleAr' | translate }}</span>
            <input type="text" formControlName="heroSubtitleAr" dir="rtl" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.heroSubtitleEn' | translate }}</span>
            <input type="text" formControlName="heroSubtitleEn" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.heroCtaAr' | translate }}</span>
            <input type="text" formControlName="heroCtaAr" dir="rtl" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.heroCtaEn' | translate }}</span>
            <input type="text" formControlName="heroCtaEn" />
          </label>
          <div class="site-settings-form__image">
            <span>{{ 'admin.settings.heroImage' | translate }}</span>
            <app-image-upload-field
              [currentImageUrl]="settings()?.heroImageUrl ?? null"
              [uploading]="heroImageUploading()"
              [errorMessage]="heroImageErrorKey() ? (heroImageErrorKey()! | translate) : null"
              (fileSelected)="onHeroImageSelected($event)"
            ></app-image-upload-field>
          </div>
        </fieldset>

        <fieldset>
          <legend>{{ 'admin.settings.about' | translate }}</legend>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.aboutTextAr' | translate }}</span>
            <textarea formControlName="aboutTextAr" dir="rtl"></textarea>
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.aboutTextEn' | translate }}</span>
            <textarea formControlName="aboutTextEn"></textarea>
          </label>
          <div class="site-settings-form__image">
            <span>{{ 'admin.settings.aboutImage' | translate }}</span>
            <app-image-upload-field
              [currentImageUrl]="settings()?.aboutImageUrl ?? null"
              [uploading]="aboutImageUploading()"
              [errorMessage]="aboutImageErrorKey() ? (aboutImageErrorKey()! | translate) : null"
              (fileSelected)="onAboutImageSelected($event)"
            ></app-image-upload-field>
          </div>
        </fieldset>

        <fieldset>
          <legend>{{ 'admin.settings.whyChooseUs' | translate }}</legend>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.whyTitleAr' | translate }}</span>
            <input type="text" formControlName="whyTitleAr" dir="rtl" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.whyTitleEn' | translate }}</span>
            <input type="text" formControlName="whyTitleEn" />
          </label>

          @for (itemGroup of whyChooseUsItemsArray.controls; track $index) {
            <div class="site-settings-form__why-item" [formGroup]="itemGroup">
              <h3>{{ 'admin.settings.whyItem' | translate }} {{ $index + 1 }}</h3>
              <label class="site-settings-form__field">
                <span>{{ 'admin.settings.whyIcon' | translate }}</span>
                <select formControlName="iconKey">
                  @for (icon of iconOptions; track icon) {
                    <option [value]="icon">{{ icon }}</option>
                  }
                </select>
              </label>
              <label class="site-settings-form__field">
                <span>{{ 'admin.settings.whyItemTitleAr' | translate }}</span>
                <input type="text" formControlName="titleAr" dir="rtl" />
              </label>
              <label class="site-settings-form__field">
                <span>{{ 'admin.settings.whyItemTitleEn' | translate }}</span>
                <input type="text" formControlName="titleEn" />
              </label>
              <label class="site-settings-form__field">
                <span>{{ 'admin.settings.whyItemDescriptionAr' | translate }}</span>
                <textarea formControlName="descriptionAr" dir="rtl"></textarea>
              </label>
              <label class="site-settings-form__field">
                <span>{{ 'admin.settings.whyItemDescriptionEn' | translate }}</span>
                <textarea formControlName="descriptionEn"></textarea>
              </label>
            </div>
          }
        </fieldset>

        <fieldset>
          <legend>{{ 'admin.settings.contact' | translate }}</legend>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.phone' | translate }}</span>
            <input type="text" formControlName="phone" />
            @if (fieldErrors()['phone']) {
              <span class="site-settings-form__field-error">{{ fieldErrors()['phone'] }}</span>
            } @else if (form.controls.phone.touched && form.controls.phone.invalid) {
              <span class="site-settings-form__field-error">{{ 'admin.settings.phoneInvalid' | translate }}</span>
            }
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.whatsapp' | translate }}</span>
            <input type="text" formControlName="whatsappNumber" />
            @if (form.controls.whatsappNumber.touched && form.controls.whatsappNumber.invalid) {
              <span class="site-settings-form__field-error">{{ 'admin.settings.phoneInvalid' | translate }}</span>
            }
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.instagram' | translate }}</span>
            <input type="text" formControlName="instagramUrl" />
            @if (form.controls.instagramUrl.touched && form.controls.instagramUrl.invalid) {
              <span class="site-settings-form__field-error">{{ 'admin.settings.urlInvalid' | translate }}</span>
            }
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.facebook' | translate }}</span>
            <input type="text" formControlName="facebookUrl" />
            @if (form.controls.facebookUrl.touched && form.controls.facebookUrl.invalid) {
              <span class="site-settings-form__field-error">{{ 'admin.settings.urlInvalid' | translate }}</span>
            }
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.addressAr' | translate }}</span>
            <input type="text" formControlName="addressAr" dir="rtl" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.addressEn' | translate }}</span>
            <input type="text" formControlName="addressEn" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.googleMapsUrl' | translate }}</span>
            <input type="text" formControlName="googleMapsUrl" />
            @if (form.controls.googleMapsUrl.touched && form.controls.googleMapsUrl.invalid) {
              <span class="site-settings-form__field-error">{{ 'admin.settings.urlInvalid' | translate }}</span>
            }
          </label>
        </fieldset>

        <fieldset>
          <legend>{{ 'admin.settings.footer' | translate }}</legend>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.footerTextAr' | translate }}</span>
            <input type="text" formControlName="footerTextAr" dir="rtl" />
          </label>
          <label class="site-settings-form__field">
            <span>{{ 'admin.settings.footerTextEn' | translate }}</span>
            <input type="text" formControlName="footerTextEn" />
          </label>
        </fieldset>

        @if (errorKey()) {
          <p class="site-settings-form__error" role="alert">{{ errorKey()! | translate }}</p>
        }
        @if (saveSuccess()) {
          <p class="site-settings-form__success">{{ 'admin.common.saved' | translate }}</p>
        }

        <button type="submit" [disabled]="saving()">
          {{ (saving() ? 'admin.common.saving' : 'admin.common.save') | translate }}
        </button>
      </form>
    </section>
  }
}
```

`frontend/src/app/features/admin/settings/site-settings-form.scss`:
```scss
.site-settings-form fieldset {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-4);
  margin-block-end: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: 36rem;
}

.site-settings-form legend {
  font-weight: 600;
  padding-inline: var(--space-2);
}

.site-settings-form__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: 0.9rem;

  input,
  select,
  textarea {
    padding: var(--space-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font: inherit;

    &:focus-visible {
      outline: 2px solid var(--color-teal);
      outline-offset: 2px;
    }
  }

  textarea {
    min-height: 4rem;
    resize: vertical;
  }
}

.site-settings-form__why-item {
  border-top: 1px dashed var(--color-border);
  padding-block-start: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);

  h3 {
    margin: 0;
    font-size: 0.9rem;
  }
}

.site-settings-form__field-error,
.site-settings-form__error {
  color: var(--color-orange);
  font-size: 0.85rem;
}

.site-settings-form__success {
  color: var(--color-teal);
  font-size: 0.9rem;
}

.site-settings-form form > button {
  padding: var(--space-2) var(--space-4);
  border: none;
  border-radius: var(--radius-sm);
  background-color: var(--color-teal);
  color: var(--color-white);
  font-weight: 600;
  cursor: pointer;
  align-self: start;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/admin/settings/site-settings-form.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../../environments/environment';
import { SiteSettingsForm } from './site-settings-form';
import { SiteSettingsAdmin } from '../../../core/models/admin/site-settings-admin.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

const sample: SiteSettingsAdmin = {
  heroHeadlineAr: null,
  heroHeadlineEn: 'Welcome',
  heroSubtitleAr: null,
  heroSubtitleEn: null,
  heroCtaAr: null,
  heroCtaEn: null,
  heroImageUrl: null,
  aboutTextAr: null,
  aboutTextEn: null,
  aboutImageUrl: null,
  whyTitleAr: null,
  whyTitleEn: null,
  whyChooseUsItems: [
    { id: 'w1', iconKey: 'QUALITY', titleAr: 'جودة', titleEn: 'Quality', descriptionAr: null, descriptionEn: null, displayOrder: 1 },
    { id: 'w2', iconKey: 'VARIETY', titleAr: 'تنوع', titleEn: 'Variety', descriptionAr: null, descriptionEn: null, displayOrder: 2 },
    { id: 'w3', iconKey: 'DETAIL', titleAr: 'دقة', titleEn: 'Detail', descriptionAr: null, descriptionEn: null, displayOrder: 3 },
    { id: 'w4', iconKey: 'SPEED', titleAr: 'سرعة', titleEn: 'Speed', descriptionAr: null, descriptionEn: null, displayOrder: 4 },
  ],
  footerTextAr: null,
  footerTextEn: null,
  phone: null,
  whatsappNumber: null,
  instagramUrl: null,
  facebookUrl: null,
  addressAr: null,
  addressEn: null,
  googleMapsUrl: null,
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('SiteSettingsForm', () => {
  let fixture: ComponentFixture<SiteSettingsForm>;
  let httpMock: HttpTestingController;

  async function setup(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [SiteSettingsForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SiteSettingsForm);
    fixture.detectChanges();
    flushTranslations(httpMock);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`).flush(sample);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => httpMock.verify());

  it('loads settings and patches the form, including all 4 Why Choose Us items', async () => {
    await setup();
    const raw = fixture.componentInstance.form.getRawValue();
    expect(raw.heroHeadlineEn).toBe('Welcome');
    expect(raw.whyChooseUsItems.length).toBe(4);
    expect(raw.whyChooseUsItems[0].titleEn).toBe('Quality');
    expect(raw.whyChooseUsItems[3].iconKey).toBe('SPEED');
  });

  it('submits the update payload preserving each why-choose-us item id', async () => {
    await setup();
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/site-settings`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.whyChooseUsItems).toEqual([
      { id: 'w1', iconKey: 'QUALITY', titleAr: 'جودة', titleEn: 'Quality', descriptionAr: null, descriptionEn: null, displayOrder: 0 },
      { id: 'w2', iconKey: 'VARIETY', titleAr: 'تنوع', titleEn: 'Variety', descriptionAr: null, descriptionEn: null, displayOrder: 1 },
      { id: 'w3', iconKey: 'DETAIL', titleAr: 'دقة', titleEn: 'Detail', descriptionAr: null, descriptionEn: null, displayOrder: 2 },
      { id: 'w4', iconKey: 'SPEED', titleAr: 'سرعة', titleEn: 'Speed', descriptionAr: null, descriptionEn: null, displayOrder: 3 },
    ]);
    req.flush(sample);
  });

  it('shows a validation error for an invalid phone number', async () => {
    await setup();
    fixture.componentInstance.form.controls.phone.setValue('not-a-phone');
    fixture.componentInstance.form.controls.phone.markAsTouched();
    fixture.detectChanges();

    expect(fixture.componentInstance.form.controls.phone.invalid).toBe(true);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.site-settings-form__field-error'),
    ).toBeTruthy();
  });

  it('uploads the hero image', async () => {
    await setup();

    const file = new File(['x'], 'hero.jpg');
    fixture.componentInstance.onHeroImageSelected(file);

    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/site-settings/hero-image`)
      .flush({ ...sample, heroImageUrl: 'https://example.com/hero.jpg' });

    await fixture.whenStable();
    expect(fixture.componentInstance.settings()?.heroImageUrl).toBe('https://example.com/hero.jpg');
  });
});
```

- [ ] **Step 4: Wire the route**

In `frontend/src/app/app.routes.ts`, import `SiteSettingsForm` and add `{ path: 'settings', component: SiteSettingsForm, title: 'Website Settings | SHAMS Printing' }` to the `admin` route's `children` array — this is the last entry; the array should now have all 7 of Tasks 8/9/10/11/12/14/15's routes.

- [ ] **Step 5: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"admin"` object:
```json
"settings": {
  "title": "Website Settings",
  "hero": "Hero Section",
  "heroHeadlineAr": "Headline (Arabic)",
  "heroHeadlineEn": "Headline (English)",
  "heroSubtitleAr": "Subtitle (Arabic)",
  "heroSubtitleEn": "Subtitle (English)",
  "heroCtaAr": "Button Label (Arabic)",
  "heroCtaEn": "Button Label (English)",
  "heroImage": "Hero Image",
  "about": "About Us Section",
  "aboutTextAr": "About Text (Arabic)",
  "aboutTextEn": "About Text (English)",
  "aboutImage": "About Image",
  "whyChooseUs": "Why Choose Us Section",
  "whyTitleAr": "Section Title (Arabic)",
  "whyTitleEn": "Section Title (English)",
  "whyItem": "Benefit",
  "whyIcon": "Icon",
  "whyItemTitleAr": "Title (Arabic)",
  "whyItemTitleEn": "Title (English)",
  "whyItemDescriptionAr": "Description (Arabic)",
  "whyItemDescriptionEn": "Description (English)",
  "contact": "Contact Details",
  "phone": "Phone Number",
  "whatsapp": "WhatsApp Number",
  "instagram": "Instagram URL",
  "facebook": "Facebook URL",
  "addressAr": "Address (Arabic)",
  "addressEn": "Address (English)",
  "googleMapsUrl": "Google Maps URL",
  "phoneInvalid": "Enter a valid phone number.",
  "urlInvalid": "Enter a valid URL starting with http:// or https://.",
  "footer": "Footer",
  "footerTextAr": "Footer Text (Arabic)",
  "footerTextEn": "Footer Text (English)"
}
```

Add to `frontend/public/i18n/ar.json`'s `"admin"` object:
```json
"settings": {
  "title": "إعدادات الموقع",
  "hero": "قسم البانر الرئيسي",
  "heroHeadlineAr": "العنوان (عربي)",
  "heroHeadlineEn": "العنوان (إنجليزي)",
  "heroSubtitleAr": "العنوان الفرعي (عربي)",
  "heroSubtitleEn": "العنوان الفرعي (إنجليزي)",
  "heroCtaAr": "نص الزر (عربي)",
  "heroCtaEn": "نص الزر (إنجليزي)",
  "heroImage": "صورة البانر الرئيسي",
  "about": "قسم من نحن",
  "aboutTextAr": "نص من نحن (عربي)",
  "aboutTextEn": "نص من نحن (إنجليزي)",
  "aboutImage": "صورة من نحن",
  "whyChooseUs": "قسم لماذا تختارنا",
  "whyTitleAr": "عنوان القسم (عربي)",
  "whyTitleEn": "عنوان القسم (إنجليزي)",
  "whyItem": "ميزة",
  "whyIcon": "الأيقونة",
  "whyItemTitleAr": "العنوان (عربي)",
  "whyItemTitleEn": "العنوان (إنجليزي)",
  "whyItemDescriptionAr": "الوصف (عربي)",
  "whyItemDescriptionEn": "الوصف (إنجليزي)",
  "contact": "بيانات الاتصال",
  "phone": "رقم الهاتف",
  "whatsapp": "رقم واتساب",
  "instagram": "رابط إنستغرام",
  "facebook": "رابط فيسبوك",
  "addressAr": "العنوان (عربي)",
  "addressEn": "العنوان (إنجليزي)",
  "googleMapsUrl": "رابط خرائط جوجل",
  "phoneInvalid": "أدخل رقم هاتف صحيحًا.",
  "urlInvalid": "أدخل رابطًا صحيحًا يبدأ بـ http:// أو https://.",
  "footer": "التذييل",
  "footerTextAr": "نص التذييل (عربي)",
  "footerTextEn": "نص التذييل (إنجليزي)"
}
```

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests (131) pass plus 4 new ones — **135 total**.

- [ ] **Step 7: Run the build**

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/app/features/admin/settings frontend/src/app/app.routes.ts frontend/public/i18n
git commit -m "feat(frontend): add Website Settings form"
```

---

## Manual verification (after all tasks land)

Automated tests cover component logic; they do not prove the admin UI actually works end-to-end against the real backend, or that it looks/behaves right in a browser. Before considering Phase 4 done:

1. Start the backend (`cd backend && mvn spring-boot:run`) and the frontend (`cd frontend && npm start`). Confirm the admin bootstrap account exists (see root `README.md`) and you know its username/password.
2. Visit `/admin` directly without logging in — confirm it redirects to `/admin/login` (the guard). Log in with the wrong password — confirm the inline error. Log in correctly — confirm it lands on the dashboard and the sidebar/stats render with real (likely zero, on a fresh database) counts.
3. Create a category (text only), confirm it appears in the category list, then open it for editing and upload a real image — confirm the image appears both in the admin edit page and on the public `/categories` page.
4. Create a product in that category, confirm it appears in the product list filtered by that category, upload 2-3 images, set a different one as main, reorder them, delete one — confirm the public product detail page's carousel reflects every change.
5. Toggle a category/product inactive — confirm it disappears from the public site but remains visible (with its inactive badge) in the admin list. Toggle a product featured — confirm it appears on the public Home page's "Our Work" section and in the admin's `/admin/featured` page; toggle it back off and confirm it disappears from both.
6. Try to delete a category that still has a product assigned — confirm the backend's 409 surfaces as the "still has products" message, not a generic error.
7. Fill in every Website Settings field (hero, about, all 4 Why Choose Us items, contact, footer) in both languages, upload the hero and about images, save, then reload the public Home page in both English and Arabic — confirm every field renders correctly, with the hero's fallback text gone now that real content exists.
8. Let the JWT expire (or manually wait out the ~30-minute TTL, or temporarily lower `JWT_ACCESS_TOKEN_TTL_MINUTES` in `backend/.env` for this test) while sitting on an admin page, then perform any action — confirm the `authErrorInterceptor` redirects to `/admin/login` rather than silently failing. Reload any `/admin/*` page directly (simulating a real page refresh) — confirm it redirects to login every time (the documented in-memory-only token trade-off, not a bug).
9. Resize the browser to a mobile width on every admin page — confirm the sidebar collapses into the drawer and every form/table remains usable.

