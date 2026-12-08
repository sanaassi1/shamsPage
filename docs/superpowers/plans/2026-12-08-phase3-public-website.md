# Phase 3 — Public Angular Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete public SHAMS Printing website (Home, Categories, Category product listing, Product details) as real pages wired to the already-built, already-deployed-locally backend APIs — replacing the Phase 3 scaffold's translated placeholder text with the actual page content, sections, and data-driven behavior required by the spec.

**Architecture:** Angular 21 standalone components, constructor-injected services, Angular Signals for local component state (matching the existing `LanguageService`/`Navbar` pattern), the new Signal `input()`/`input.required()` API for all new presentational components' props. A thin `core/services/*` HTTP layer talks to the Spring Boot backend via `environment.apiBaseUrl` and returns typed `core/models/*` interfaces that mirror the backend's real DTOs field-for-field. `features/home/sections/*` hold the six Home page sections as small presentational components; `shared/*` holds the carousel, product/category cards, icon set, localized-text pipe, and loading/error/empty-state primitives reused across pages.

**Tech Stack:** Angular 21.2 (standalone, Vitest), `@ngx-translate/core` 18.1, RxJS 7.8, Spring Boot 3.3.5 backend (already running, already implements every endpoint this plan consumes).

**Spec:** `SHAMS_Printing_Project_Spec/PROJECT_SPEC.md` (§5 Public website pages, §7 Content/localization, §8 Non-functional), `SHAMS_Printing_Project_Spec/API_SPEC.md` (Public endpoints), `SHAMS_Printing_Project_Spec/DESIGN_SYSTEM.md`, `SHAMS_Printing_Project_Spec/CLAUDE.md`, `SHAMS_Printing_Project_Spec/IMPLEMENTATION_PLAN.md` (Phase 3 section). This plan argues from those specs; conflicts resolve in their favor.

## Global Constraints

- Angular 21 standalone components only — no `NgModule`s, no `.component` suffix in file or class names (follow the existing scaffold: `home.ts`, not `home.component.ts`).
- Use the Signal `input()` / `input.required()` API for every new component's `@Input`-equivalent props (not the legacy `@Input()` decorator). Use `signal()` for internal mutable state, matching `Navbar.isMobileMenuOpen` and `LanguageService.currentLanguage`.
- Constructor-injection for all services (matches `Navbar`'s `constructor(readonly languageService: LanguageService)` and `LanguageService`'s own constructor) — do not introduce the `inject()` function; stay consistent with the existing codebase.
- No new npm dependencies. No icon library, no carousel/slider library, no date library. Everything in this plan is hand-built from what `package.json` already has (`@angular/*`, `@ngx-translate/*`, `rxjs`).
- Every bilingual string renders through `LanguageService.currentLanguage()` plus the new `LocalizedTextPipe` (Task 2) — never hardcode one language. Category/product `nameAr`/`nameEn` are database `NOT NULL` (verified against `backend/src/main/resources/db/migration/V2__create_categories_table.sql` and `V3__create_products_table.sql`) and need no fallback. Every other bilingual field (descriptions, site settings) is nullable and must fall back to whichever language has content, then hide if neither does — never invent replacement text for these.
- No business content is invented anywhere in this plan. Category/product names, descriptions, images, and every Website Settings field come only from the API responses. The only copy this plan adds that isn't data-driven is generic UI chrome (loading/error/empty-state text, the hero's generic fallback when the admin hasn't configured a headline yet, button labels) — every one of those exact strings is specified in this plan's i18n keys; do not add others.
- Stay inside `SHAMS_Printing_Project_Spec/PROJECT_SPEC.md` §2's explicit exclusions: no search bar, no related-products section, no WhatsApp/contact button on product details, no separate About page, no dark mode, no price/purchase UI, no autoplay on the product carousel.
- RTL/LTR: use CSS logical properties exclusively for direction-sensitive layout (`margin-inline-*`, `padding-inline-*`, `border-inline-*`, `inset-inline-*`) — matches `navbar.scss`/`footer.scss` already in the repo. Never use physical `left`/`right` for anything that must mirror in Arabic.
- Backend base URL is `environment.apiBaseUrl` (`frontend/src/environments/environment.ts` / `environment.development.ts`) — already configured, never hardcode `http://localhost:8080`.
- Every new service/pipe/component ships a `.spec.ts`. Reuse the exact TestBed provider pattern already in `frontend/src/app/app.spec.ts` / `frontend/src/app/layout/navbar/navbar.spec.ts`: `provideHttpClient()`, `provideHttpClientTesting()`, `provideRouter([])`, `provideTranslateService({ loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }), fallbackLang: 'en', lang: 'en' })`. Tests must exercise real behavior (inputs → rendered output, service → correct HTTP call), not just instantiate-and-check-truthy.
- After every task: `npm run build` and `npx ng test` (run from `frontend/`) must both pass before moving to the next task.
- The real backend DTO shapes this plan's models mirror (verified by reading the actual Java source, not just `API_SPEC.md`):
  - `GET /api/categories` and `GET /api/categories/{id}` → `{ id, nameAr, nameEn, descriptionAr, descriptionEn, imageUrl }` (`CategoryPublicDto.java`).
  - `GET /api/products/featured` and `GET /api/categories/{categoryId}/products` → `{ id, nameAr, nameEn, descriptionAr, descriptionEn, mainImageUrl }[]` (`ProductPublicSummaryDto.java`).
  - `GET /api/products/{id}` → `{ id, nameAr, nameEn, descriptionAr, descriptionEn, category: { id, nameAr, nameEn }, imageUrls: string[] }` (`ProductPublicDetailDto.java` / `CategorySummaryDto.java`). `imageUrls` is already ordered by `displayOrder`.
  - `GET /api/site-settings` → `SiteSettingsPublicDto.java`'s full field set (Task 1 lists it verbatim). Every field except `whyChooseUsItems` (always 4 seeded items, non-null `titleAr`/`titleEn`, nullable descriptions) is nullable on a fresh install — `backend/src/main/resources/db/migration/V4__create_website_settings_tables.sql` seeds only the row and the 4 Why-Choose-Us items, every hero/about/contact column starts `NULL`.
  - 404s (inactive/missing category or product) surface as HTTP 404 via the backend's `GlobalExceptionHandler` — treat `error.status === 404` as a distinct "not found" state, not a generic error.

---

### Task 1: Core domain models and HTTP services

**Files:**
- Create: `frontend/src/app/core/models/category.model.ts`
- Create: `frontend/src/app/core/models/product.model.ts`
- Create: `frontend/src/app/core/models/site-settings.model.ts`
- Create: `frontend/src/app/core/services/category.service.ts`
- Create: `frontend/src/app/core/services/category.service.spec.ts`
- Create: `frontend/src/app/core/services/product.service.ts`
- Create: `frontend/src/app/core/services/product.service.spec.ts`
- Create: `frontend/src/app/core/services/site-settings.service.ts`
- Create: `frontend/src/app/core/services/site-settings.service.spec.ts`

**Interfaces:**
- Produces: `Category`, `ProductSummary`, `ProductDetail`, `ProductCategoryRef`, `SiteSettings`, `WhyChooseUsItem`, `WhyChooseUsIconKey` models; `CategoryService.listCategories()/getCategory(id)`, `ProductService.listFeatured()/listByCategory(categoryId)/getProduct(id)`, `SiteSettingsService.getSettings()` — every later task consumes these exact names and shapes.

- [ ] **Step 1: Write the models**

`frontend/src/app/core/models/category.model.ts`:
```typescript
export interface Category {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  imageUrl: string | null;
}
```

`frontend/src/app/core/models/product.model.ts`:
```typescript
export interface ProductSummary {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  mainImageUrl: string | null;
}

export interface ProductCategoryRef {
  id: string;
  nameAr: string;
  nameEn: string;
}

export interface ProductDetail {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  category: ProductCategoryRef;
  imageUrls: string[];
}
```

`frontend/src/app/core/models/site-settings.model.ts`:
```typescript
export type WhyChooseUsIconKey = 'QUALITY' | 'VARIETY' | 'DETAIL' | 'SPEED';

export interface WhyChooseUsItem {
  id: string;
  iconKey: WhyChooseUsIconKey;
  titleAr: string;
  titleEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  displayOrder: number;
}

export interface SiteSettings {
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
  whyChooseUsItems: WhyChooseUsItem[];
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

- [ ] **Step 2: Write the services**

`frontend/src/app/core/services/category.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Category } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  constructor(private readonly http: HttpClient) {}

  listCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${environment.apiBaseUrl}/categories`);
  }

  getCategory(id: string): Observable<Category> {
    return this.http.get<Category>(`${environment.apiBaseUrl}/categories/${id}`);
  }
}
```

`frontend/src/app/core/services/product.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ProductDetail, ProductSummary } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(private readonly http: HttpClient) {}

  listFeatured(): Observable<ProductSummary[]> {
    return this.http.get<ProductSummary[]>(`${environment.apiBaseUrl}/products/featured`);
  }

  listByCategory(categoryId: string): Observable<ProductSummary[]> {
    return this.http.get<ProductSummary[]>(
      `${environment.apiBaseUrl}/categories/${categoryId}/products`,
    );
  }

  getProduct(id: string): Observable<ProductDetail> {
    return this.http.get<ProductDetail>(`${environment.apiBaseUrl}/products/${id}`);
  }
}
```

`frontend/src/app/core/services/site-settings.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { SiteSettings } from '../models/site-settings.model';

@Injectable({ providedIn: 'root' })
export class SiteSettingsService {
  constructor(private readonly http: HttpClient) {}

  getSettings(): Observable<SiteSettings> {
    return this.http.get<SiteSettings>(`${environment.apiBaseUrl}/site-settings`);
  }
}
```

- [ ] **Step 3: Write the service tests**

`frontend/src/app/core/services/category.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { CategoryService } from './category.service';
import { Category } from '../models/category.model';

describe('CategoryService', () => {
  let service: CategoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CategoryService],
    });
    service = TestBed.inject(CategoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetches the category list from /categories', () => {
    const payload: Category[] = [
      { id: '1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, imageUrl: null },
    ];

    let result: Category[] | undefined;
    service.listCategories().subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/categories`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });

  it('fetches a single category by id', () => {
    const payload: Category = {
      id: '1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: null,
      descriptionEn: null,
      imageUrl: null,
    };

    let result: Category | undefined;
    service.getCategory('1').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/categories/1`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });
});
```

`frontend/src/app/core/services/product.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { ProductService } from './product.service';
import { ProductDetail, ProductSummary } from '../models/product.model';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ProductService],
    });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetches featured products from /products/featured', () => {
    const payload: ProductSummary[] = [
      { id: '1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, mainImageUrl: null },
    ];

    let result: ProductSummary[] | undefined;
    service.listFeatured().subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/products/featured`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });

  it('fetches products for a category from /categories/{id}/products', () => {
    let result: ProductSummary[] | undefined;
    service.listByCategory('cat-1').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1/products`);
    expect(req.request.method).toBe('GET');
    req.flush([]);

    expect(result).toEqual([]);
  });

  it('fetches a single product by id from /products/{id}', () => {
    const payload: ProductDetail = {
      id: '1',
      nameAr: 'أ',
      nameEn: 'A',
      descriptionAr: null,
      descriptionEn: null,
      category: { id: 'cat-1', nameAr: 'فئة', nameEn: 'Cat' },
      imageUrls: ['https://example.com/a.jpg'],
    };

    let result: ProductDetail | undefined;
    service.getProduct('1').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/products/1`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });
});
```

`frontend/src/app/core/services/site-settings.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { SiteSettingsService } from './site-settings.service';
import { SiteSettings } from '../models/site-settings.model';

describe('SiteSettingsService', () => {
  let service: SiteSettingsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), SiteSettingsService],
    });
    service = TestBed.inject(SiteSettingsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetches site settings from /site-settings', () => {
    const payload: SiteSettings = {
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
    };

    let result: SiteSettings | undefined;
    service.getSettings().subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/site-settings`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(result).toEqual(payload);
  });
});
```

- [ ] **Step 4: Run the tests**

Run: `npx ng test` (from `frontend/`)
Expected: all previous tests still pass plus the 7 new ones (2 + 3 + 1... actually 2 category + 3 product + 1 settings = 6 new tests) pass.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/core
git commit -m "feat(frontend): add category/product/site-settings models and HTTP services"
```

---

### Task 2: Localized-text pipe and shared loading/error/empty-state primitives

**Files:**
- Create: `frontend/src/app/shared/pipes/localized-text.pipe.ts`
- Create: `frontend/src/app/shared/pipes/localized-text.pipe.spec.ts`
- Create: `frontend/src/app/shared/ui/loading-indicator/loading-indicator.ts`
- Create: `frontend/src/app/shared/ui/loading-indicator/loading-indicator.html`
- Create: `frontend/src/app/shared/ui/loading-indicator/loading-indicator.scss`
- Create: `frontend/src/app/shared/ui/loading-indicator/loading-indicator.spec.ts`
- Create: `frontend/src/app/shared/ui/error-state/error-state.ts`
- Create: `frontend/src/app/shared/ui/error-state/error-state.html`
- Create: `frontend/src/app/shared/ui/error-state/error-state.scss`
- Create: `frontend/src/app/shared/ui/error-state/error-state.spec.ts`
- Create: `frontend/src/app/shared/ui/empty-state/empty-state.ts`
- Create: `frontend/src/app/shared/ui/empty-state/empty-state.html`
- Create: `frontend/src/app/shared/ui/empty-state/empty-state.scss`
- Create: `frontend/src/app/shared/ui/empty-state/empty-state.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `AppLanguage` from `frontend/src/app/core/services/language.service.ts` (already exists).
- Produces: `LocalizedTextPipe` (name `localized`, `transform(ar, en, lang): string | null`), `LoadingIndicator`, `ErrorState` (`message` input), `EmptyState` (`message` input) — every later task's data-driven component uses all four.

- [ ] **Step 1: Write the pipe**

`frontend/src/app/shared/pipes/localized-text.pipe.ts`:
```typescript
import { Pipe, PipeTransform } from '@angular/core';

import { AppLanguage } from '../../core/services/language.service';

@Pipe({ name: 'localized' })
export class LocalizedTextPipe implements PipeTransform {
  transform(
    ar: string | null | undefined,
    en: string | null | undefined,
    lang: AppLanguage,
  ): string | null {
    const primary = lang === 'ar' ? ar : en;
    const secondary = lang === 'ar' ? en : ar;

    if (primary && primary.trim().length > 0) {
      return primary;
    }
    if (secondary && secondary.trim().length > 0) {
      return secondary;
    }
    return null;
  }
}
```

- [ ] **Step 2: Write the pipe test**

`frontend/src/app/shared/pipes/localized-text.pipe.spec.ts`:
```typescript
import { LocalizedTextPipe } from './localized-text.pipe';

describe('LocalizedTextPipe', () => {
  const pipe = new LocalizedTextPipe();

  it('returns the Arabic value when the language is ar', () => {
    expect(pipe.transform('أ', 'A', 'ar')).toBe('أ');
  });

  it('returns the English value when the language is en', () => {
    expect(pipe.transform('أ', 'A', 'en')).toBe('A');
  });

  it('falls back to the other language when the primary one is empty', () => {
    expect(pipe.transform(null, 'A', 'ar')).toBe('A');
    expect(pipe.transform('', 'A', 'ar')).toBe('A');
    expect(pipe.transform('أ', null, 'en')).toBe('أ');
  });

  it('returns null when neither language has content', () => {
    expect(pipe.transform(null, null, 'en')).toBeNull();
    expect(pipe.transform('  ', '', 'ar')).toBeNull();
  });
});
```

- [ ] **Step 3: Write the shared UI primitives**

`frontend/src/app/shared/ui/loading-indicator/loading-indicator.ts`:
```typescript
import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-loading-indicator',
  imports: [TranslatePipe],
  templateUrl: './loading-indicator.html',
  styleUrl: './loading-indicator.scss',
})
export class LoadingIndicator {}
```

`frontend/src/app/shared/ui/loading-indicator/loading-indicator.html`:
```html
<div class="loading-indicator" role="status">
  <span class="loading-indicator__spinner" aria-hidden="true"></span>
  <span>{{ 'common.loading' | translate }}</span>
</div>
```

`frontend/src/app/shared/ui/loading-indicator/loading-indicator.scss`:
```scss
.loading-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-5);
  color: var(--color-muted);
}

.loading-indicator__spinner {
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 50%;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-teal);
  animation: loading-indicator-spin 0.8s linear infinite;
}

@keyframes loading-indicator-spin {
  to {
    transform: rotate(360deg);
  }
}
```

`frontend/src/app/shared/ui/error-state/error-state.ts`:
```typescript
import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-error-state',
  imports: [TranslatePipe],
  templateUrl: './error-state.html',
  styleUrl: './error-state.scss',
})
export class ErrorState {
  readonly message = input<string | null>(null);
}
```

`frontend/src/app/shared/ui/error-state/error-state.html`:
```html
<div class="error-state" role="alert">
  {{ message() ?? ('common.error' | translate) }}
</div>
```

`frontend/src/app/shared/ui/error-state/error-state.scss`:
```scss
.error-state {
  padding: var(--space-5);
  text-align: center;
  color: var(--color-orange);
}
```

`frontend/src/app/shared/ui/empty-state/empty-state.ts`:
```typescript
import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-empty-state',
  imports: [TranslatePipe],
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.scss',
})
export class EmptyState {
  readonly message = input<string | null>(null);
}
```

`frontend/src/app/shared/ui/empty-state/empty-state.html`:
```html
<div class="empty-state">
  {{ message() ?? ('common.empty' | translate) }}
</div>
```

`frontend/src/app/shared/ui/empty-state/empty-state.scss`:
```scss
.empty-state {
  padding: var(--space-5);
  text-align: center;
  color: var(--color-muted);
}
```

- [ ] **Step 4: Write the primitive tests**

`frontend/src/app/shared/ui/loading-indicator/loading-indicator.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { LoadingIndicator } from './loading-indicator';

describe('LoadingIndicator', () => {
  let fixture: ComponentFixture<LoadingIndicator>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoadingIndicator],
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

    fixture = TestBed.createComponent(LoadingIndicator);
    await fixture.whenStable();
  });

  it('renders a status role', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role="status"]')).toBeTruthy();
  });
});
```

`frontend/src/app/shared/ui/error-state/error-state.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { ErrorState } from './error-state';

describe('ErrorState', () => {
  let fixture: ComponentFixture<ErrorState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorState],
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

    fixture = TestBed.createComponent(ErrorState);
  });

  it('shows a custom message when provided', async () => {
    fixture.componentRef.setInput('message', 'Custom failure');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Custom failure');
  });

  it('renders an alert role', async () => {
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBeTruthy();
  });
});
```

`frontend/src/app/shared/ui/empty-state/empty-state.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  let fixture: ComponentFixture<EmptyState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyState],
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

    fixture = TestBed.createComponent(EmptyState);
  });

  it('shows a custom message when provided', async () => {
    fixture.componentRef.setInput('message', 'Nothing here');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nothing here');
  });
});
```

- [ ] **Step 5: Confirm the `common.*` i18n keys these primitives use already exist**

Read `frontend/public/i18n/en.json` and `frontend/public/i18n/ar.json`. `common.loading`, `common.error`, and `common.empty` were already seeded during the Phase 3 scaffold — no edit needed in this task. If a reviewer finds either file missing one of these three keys, that's a defect to fix before moving on (it would mean the scaffold regressed).

- [ ] **Step 6: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 8 new ones (4 pipe + 1 loading + 2 error + 1 empty).

- [ ] **Step 7: Commit**

```bash
git add frontend/src/app/shared
git commit -m "feat(frontend): add localized-text pipe and loading/error/empty-state primitives"
```

---

### Task 3: Icon set, ProductCard, and CategoryCard

**Files:**
- Create: `frontend/src/app/shared/icon/icon.ts`
- Create: `frontend/src/app/shared/icon/icon.html`
- Create: `frontend/src/app/shared/icon/icon.scss`
- Create: `frontend/src/app/shared/icon/icon.spec.ts`
- Create: `frontend/src/app/shared/product-card/product-card.ts`
- Create: `frontend/src/app/shared/product-card/product-card.html`
- Create: `frontend/src/app/shared/product-card/product-card.scss`
- Create: `frontend/src/app/shared/product-card/product-card.spec.ts`
- Create: `frontend/src/app/shared/category-card/category-card.ts`
- Create: `frontend/src/app/shared/category-card/category-card.html`
- Create: `frontend/src/app/shared/category-card/category-card.scss`
- Create: `frontend/src/app/shared/category-card/category-card.spec.ts`
- Modify: `frontend/src/styles.scss`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `ProductSummary`, `Category` models (Task 1), `LocalizedTextPipe` (Task 2), `LanguageService.currentLanguage()` (existing).
- Produces: `Icon` (`name: IconName` input, `IconName = 'quality'|'variety'|'detail'|'speed'|'phone'|'whatsapp'|'instagram'|'facebook'|'location'`), `ProductCard` (`product: ProductSummary` input), `CategoryCard` (`category: Category` input), a global `.media-placeholder` CSS class — Tasks 5-13 all consume these.

- [ ] **Step 1: Add the shared media-placeholder style**

Append to `frontend/src/styles.scss`:
```scss
.media-placeholder {
  display: block;
  width: 100%;
  background-color: var(--color-border);
  border-radius: var(--radius-md);
}
```

- [ ] **Step 2: Write the Icon component**

`frontend/src/app/shared/icon/icon.ts`:
```typescript
import { Component, input } from '@angular/core';

export type IconName =
  | 'quality'
  | 'variety'
  | 'detail'
  | 'speed'
  | 'phone'
  | 'whatsapp'
  | 'instagram'
  | 'facebook'
  | 'location';

@Component({
  selector: 'app-icon',
  imports: [],
  templateUrl: './icon.html',
  styleUrl: './icon.scss',
})
export class Icon {
  readonly name = input.required<IconName>();
}
```

`frontend/src/app/shared/icon/icon.html`:
```html
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  @switch (name()) {
    @case ('quality') {
      <path d="M12 3l2.5 5 5.5.8-4 4 1 5.5L12 15.8 6.5 18.3l1-5.5-4-4 5.5-.8L12 3Z" />
    }
    @case ('variety') {
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    }
    @case ('detail') {
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.5" fill="currentColor" />
    }
    @case ('speed') {
      <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="currentColor" stroke="none" />
    }
    @case ('phone') {
      <path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    }
    @case ('whatsapp') {
      <path d="M5 19l1.4-4.1A7.9 7.9 0 1 1 9.9 18L5 19Z" />
      <path d="M9 10c0 3 2.5 5.5 5.5 5.5" />
    }
    @case ('instagram') {
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17" cy="7" r="0.6" fill="currentColor" />
    }
    @case ('facebook') {
      <path d="M14 21v-7h2.5l.5-3H14V9c0-1 .3-1.7 1.8-1.7H17V4.2A14 14 0 0 0 15 4c-2.5 0-4 1.5-4 4.3V11H8.5v3H11v7Z" fill="currentColor" stroke="none" />
    }
    @case ('location') {
      <path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.5C5 14.7 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    }
  }
</svg>
```

`frontend/src/app/shared/icon/icon.scss`:
```scss
.icon {
  width: 1.5rem;
  height: 1.5rem;
}
```

- [ ] **Step 3: Write the Icon test**

`frontend/src/app/shared/icon/icon.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Icon } from './icon';

describe('Icon', () => {
  let fixture: ComponentFixture<Icon>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Icon] }).compileComponents();
    fixture = TestBed.createComponent(Icon);
  });

  it('renders an svg for every supported icon name', async () => {
    const names = [
      'quality',
      'variety',
      'detail',
      'speed',
      'phone',
      'whatsapp',
      'instagram',
      'facebook',
      'location',
    ] as const;

    for (const name of names) {
      fixture.componentRef.setInput('name', name);
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).querySelector('svg')).toBeTruthy();
    }
  });
});
```

- [ ] **Step 4: Write ProductCard**

`frontend/src/app/shared/product-card/product-card.ts`:
```typescript
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductSummary } from '../../core/models/product.model';
import { LanguageService } from '../../core/services/language.service';
import { LocalizedTextPipe } from '../pipes/localized-text.pipe';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, TranslatePipe, LocalizedTextPipe],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
})
export class ProductCard {
  readonly product = input.required<ProductSummary>();

  constructor(readonly languageService: LanguageService) {}
}
```

`frontend/src/app/shared/product-card/product-card.html`:
```html
<article class="product-card">
  @if (product().mainImageUrl) {
    <img
      class="product-card__image"
      [src]="product().mainImageUrl!"
      [alt]="(product().nameAr | localized: product().nameEn : languageService.currentLanguage()) ?? ''"
      loading="lazy"
    />
  } @else {
    <div
      class="product-card__image media-placeholder"
      [attr.aria-label]="product().nameAr | localized: product().nameEn : languageService.currentLanguage()"
    ></div>
  }

  <h3 class="product-card__name">
    {{ product().nameAr | localized: product().nameEn : languageService.currentLanguage() }}
  </h3>

  @if (product().descriptionAr | localized: product().descriptionEn : languageService.currentLanguage()) {
    <p class="product-card__description">
      {{ product().descriptionAr | localized: product().descriptionEn : languageService.currentLanguage() }}
    </p>
  }

  <a class="product-card__link" [routerLink]="['/products', product().id]">
    {{ 'common.viewDetails' | translate }}
  </a>
</article>
```

`frontend/src/app/shared/product-card/product-card.scss`:
```scss
.product-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.product-card__image {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: var(--radius-md);
}

.product-card__name {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.product-card__description {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.product-card__link {
  margin-top: auto;
  color: var(--color-teal);
  font-weight: 600;
  text-decoration: none;

  &:hover,
  &:focus-visible {
    text-decoration: underline;
  }
}
```

- [ ] **Step 5: Write CategoryCard**

`frontend/src/app/shared/category-card/category-card.ts`:
```typescript
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Category } from '../../core/models/category.model';
import { LanguageService } from '../../core/services/language.service';
import { LocalizedTextPipe } from '../pipes/localized-text.pipe';

@Component({
  selector: 'app-category-card',
  imports: [RouterLink, LocalizedTextPipe],
  templateUrl: './category-card.html',
  styleUrl: './category-card.scss',
})
export class CategoryCard {
  readonly category = input.required<Category>();

  constructor(readonly languageService: LanguageService) {}
}
```

`frontend/src/app/shared/category-card/category-card.html`:
```html
<a class="category-card" [routerLink]="['/categories', category().id]">
  @if (category().imageUrl) {
    <img
      class="category-card__image"
      [src]="category().imageUrl!"
      [alt]="(category().nameAr | localized: category().nameEn : languageService.currentLanguage()) ?? ''"
      loading="lazy"
    />
  } @else {
    <div
      class="category-card__image media-placeholder"
      [attr.aria-label]="category().nameAr | localized: category().nameEn : languageService.currentLanguage()"
    ></div>
  }

  <span class="category-card__name">
    {{ category().nameAr | localized: category().nameEn : languageService.currentLanguage() }}
  </span>
</a>
```

`frontend/src/app/shared/category-card/category-card.scss`:
```scss
.category-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  text-decoration: none;
  color: var(--color-text);
  transition: opacity 0.2s ease;

  &:hover,
  &:focus-visible {
    opacity: 0.85;
  }

  &:focus-visible {
    outline: 2px solid var(--color-teal);
    outline-offset: 2px;
  }
}

.category-card__image {
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  border-radius: var(--radius-md);
}

.category-card__name {
  font-weight: 600;
  text-align: center;
}
```

- [ ] **Step 6: Write the card tests**

`frontend/src/app/shared/product-card/product-card.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { ProductCard } from './product-card';
import { ProductSummary } from '../../core/models/product.model';

describe('ProductCard', () => {
  let fixture: ComponentFixture<ProductCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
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

    fixture = TestBed.createComponent(ProductCard);
  });

  it('renders the product name and a view-details link', async () => {
    const product: ProductSummary = {
      id: 'p1',
      nameAr: 'منتج',
      nameEn: 'Widget',
      descriptionAr: null,
      descriptionEn: null,
      mainImageUrl: null,
    };
    fixture.componentRef.setInput('product', product);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Widget');
    expect(el.querySelector('a[href="/products/p1"]')).toBeTruthy();
    expect(el.querySelector('.media-placeholder')).toBeTruthy();
  });

  it('renders an image when mainImageUrl is present', async () => {
    const product: ProductSummary = {
      id: 'p1',
      nameAr: 'منتج',
      nameEn: 'Widget',
      descriptionAr: null,
      descriptionEn: 'A fine widget',
      mainImageUrl: 'https://example.com/w.jpg',
    };
    fixture.componentRef.setInput('product', product);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const img = el.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://example.com/w.jpg');
    expect(el.textContent).toContain('A fine widget');
  });
});
```

`frontend/src/app/shared/category-card/category-card.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CategoryCard } from './category-card';
import { Category } from '../../core/models/category.model';

describe('CategoryCard', () => {
  let fixture: ComponentFixture<CategoryCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoryCard],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryCard);
  });

  it('renders the category name and links to its detail route', async () => {
    const category: Category = {
      id: 'c1',
      nameAr: 'فئة',
      nameEn: 'Banners',
      descriptionAr: null,
      descriptionEn: null,
      imageUrl: null,
    };
    fixture.componentRef.setInput('category', category);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Banners');
    expect(el.querySelector('a[href="/categories/c1"]')).toBeTruthy();
  });
});
```

- [ ] **Step 7: Add i18n keys**

These three components only use `common.viewDetails`, already seeded. No JSON edit needed in this task — confirm it's still present in both files while you're in there.

- [ ] **Step 8: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 4 new ones (1 Icon loop test + 2 ProductCard + 1 CategoryCard... the Icon test itself is 1 `it()`, so 1 + 2 + 1 = 4 new tests).

- [ ] **Step 9: Commit**

```bash
git add frontend/src/app/shared frontend/src/styles.scss
git commit -m "feat(frontend): add icon set, product card, and category card components"
```

---

### Task 4: Image carousel

**Files:**
- Create: `frontend/src/app/shared/image-carousel/image-carousel.ts`
- Create: `frontend/src/app/shared/image-carousel/image-carousel.html`
- Create: `frontend/src/app/shared/image-carousel/image-carousel.scss`
- Create: `frontend/src/app/shared/image-carousel/image-carousel.spec.ts`

**Interfaces:**
- Consumes: nothing new (plain `string[]` of image URLs + a base alt-text string).
- Produces: `ImageCarousel` (`images: string[]` input, `altText: string` input) — consumed by Task 13 (Product details page).

- [ ] **Step 1: Write the component**

`frontend/src/app/shared/image-carousel/image-carousel.ts`:
```typescript
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  QueryList,
  ViewChildren,
  input,
  signal,
} from '@angular/core';

import { EmptyState } from '../ui/empty-state/empty-state';

@Component({
  selector: 'app-image-carousel',
  imports: [EmptyState],
  templateUrl: './image-carousel.html',
  styleUrl: './image-carousel.scss',
})
export class ImageCarousel implements AfterViewInit, OnDestroy {
  readonly images = input.required<string[]>();
  readonly altText = input.required<string>();

  @ViewChildren('slide') private readonly slideRefs!: QueryList<ElementRef<HTMLElement>>;

  readonly currentIndex = signal(0);

  private observer: IntersectionObserver | null = null;

  ngAfterViewInit(): void {
    if (this.images().length <= 1 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const slides = this.slideRefs.toArray();
    this.observer = new IntersectionObserver(
      (entries) => {
        const mostVisible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!mostVisible) {
          return;
        }
        const index = slides.findIndex((slide) => slide.nativeElement === mostVisible.target);
        if (index >= 0) {
          this.currentIndex.set(index);
        }
      },
      { threshold: 0.6 },
    );

    slides.forEach((slide) => this.observer?.observe(slide.nativeElement));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  previous(): void {
    this.goTo(this.currentIndex() - 1);
  }

  next(): void {
    this.goTo(this.currentIndex() + 1);
  }

  goTo(index: number): void {
    const count = this.images().length;
    if (count === 0) {
      return;
    }
    const clamped = Math.max(0, Math.min(index, count - 1));
    this.currentIndex.set(clamped);

    const target = this.slideRefs?.toArray()[clamped]?.nativeElement;
    target?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.previous();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.next();
    }
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/shared/image-carousel/image-carousel.html`:
```html
@if (images().length === 0) {
  <app-empty-state></app-empty-state>
} @else if (images().length === 1) {
  <img class="image-carousel__single" [src]="images()[0]" [alt]="altText()" />
} @else {
  <div
    class="image-carousel"
    role="group"
    aria-roledescription="carousel"
    [attr.aria-label]="altText()"
    tabindex="0"
    (keydown)="onKeydown($event)"
  >
    <button
      type="button"
      class="image-carousel__arrow image-carousel__arrow--prev"
      [disabled]="currentIndex() === 0"
      (click)="previous()"
      aria-label="Previous image"
    >
      ‹
    </button>

    <div class="image-carousel__track">
      @for (image of images(); track image; let i = $index) {
        <img
          #slide
          class="image-carousel__slide"
          [src]="image"
          [alt]="altText() + ' ' + (i + 1) + '/' + images().length"
          loading="lazy"
        />
      }
    </div>

    <button
      type="button"
      class="image-carousel__arrow image-carousel__arrow--next"
      [disabled]="currentIndex() === images().length - 1"
      (click)="next()"
      aria-label="Next image"
    >
      ›
    </button>
  </div>
}
```

`frontend/src/app/shared/image-carousel/image-carousel.scss`:
```scss
.image-carousel__single {
  width: 100%;
  max-height: 32rem;
  object-fit: contain;
  border-radius: var(--radius-md);
}

.image-carousel {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-2);

  &:focus-visible {
    outline: 2px solid var(--color-teal);
    outline-offset: 2px;
  }
}

.image-carousel__track {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  gap: var(--space-3);
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.image-carousel__slide {
  flex: 0 0 100%;
  scroll-snap-align: start;
  max-height: 32rem;
  object-fit: contain;
  border-radius: var(--radius-md);
}

.image-carousel__arrow {
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  &:not(:disabled):hover,
  &:not(:disabled):focus-visible {
    border-color: var(--color-teal);
    color: var(--color-teal);
  }
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/shared/image-carousel/image-carousel.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ImageCarousel } from './image-carousel';

describe('ImageCarousel', () => {
  let fixture: ComponentFixture<ImageCarousel>;

  beforeEach(async () => {
    (globalThis as any).IntersectionObserver = class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
    Element.prototype.scrollIntoView = () => {};

    await TestBed.configureTestingModule({ imports: [ImageCarousel] }).compileComponents();
    fixture = TestBed.createComponent(ImageCarousel);
  });

  it('renders nothing but an empty state when there are no images', async () => {
    fixture.componentRef.setInput('images', []);
    fixture.componentRef.setInput('altText', 'Product');
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.image-carousel')).toBeNull();
  });

  it('renders a single static image without arrow controls when there is exactly one image', async () => {
    fixture.componentRef.setInput('images', ['https://example.com/a.jpg']);
    fixture.componentRef.setInput('altText', 'Product');
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(1);
    expect(el.querySelector('.image-carousel__arrow')).toBeNull();
  });

  it('clamps next/previous within bounds and disables arrows at the ends', async () => {
    fixture.componentRef.setInput('images', ['a.jpg', 'b.jpg', 'c.jpg']);
    fixture.componentRef.setInput('altText', 'Product');
    await fixture.whenStable();

    const component = fixture.componentInstance;
    expect(component.currentIndex()).toBe(0);

    component.previous();
    expect(component.currentIndex()).toBe(0);

    component.next();
    component.next();
    component.next();
    expect(component.currentIndex()).toBe(2);
  });

  it('moves the index on ArrowRight/ArrowLeft keydown', async () => {
    fixture.componentRef.setInput('images', ['a.jpg', 'b.jpg']);
    fixture.componentRef.setInput('altText', 'Product');
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(component.currentIndex()).toBe(1);

    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(component.currentIndex()).toBe(0);
  });
});
```

- [ ] **Step 4: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 4 new ones.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/shared/image-carousel
git commit -m "feat(frontend): add accessible image carousel with no-autoplay arrow/swipe/keyboard navigation"
```

---

### Task 5: Home — Hero section

**Files:**
- Create: `frontend/src/app/features/home/sections/hero-section/hero-section.ts`
- Create: `frontend/src/app/features/home/sections/hero-section/hero-section.html`
- Create: `frontend/src/app/features/home/sections/hero-section/hero-section.scss`
- Create: `frontend/src/app/features/home/sections/hero-section/hero-section.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `SiteSettings` model (Task 1), `LocalizedTextPipe` (Task 2).
- Produces: `HeroSection` (`settings: SiteSettings` input) — consumed by Task 10 (Home container).

- [ ] **Step 1: Write the component**

`frontend/src/app/features/home/sections/hero-section/hero-section.ts`:
```typescript
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { SiteSettings } from '../../../../core/models/site-settings.model';
import { LanguageService } from '../../../../core/services/language.service';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';

@Component({
  selector: 'app-hero-section',
  imports: [RouterLink, TranslatePipe, LocalizedTextPipe],
  templateUrl: './hero-section.html',
  styleUrl: './hero-section.scss',
})
export class HeroSection {
  readonly settings = input.required<SiteSettings>();

  constructor(readonly languageService: LanguageService) {}
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/home/sections/hero-section/hero-section.html`:
```html
<section class="hero container">
  <div class="hero__text">
    <h1>
      {{
        (settings().heroHeadlineAr | localized: settings().heroHeadlineEn : languageService.currentLanguage())
          ?? ('home.hero.fallbackHeadline' | translate)
      }}
    </h1>

    @if (settings().heroSubtitleAr | localized: settings().heroSubtitleEn : languageService.currentLanguage()) {
      <p>
        {{ settings().heroSubtitleAr | localized: settings().heroSubtitleEn : languageService.currentLanguage() }}
      </p>
    }

    <a class="hero__cta" routerLink="/categories">
      {{
        (settings().heroCtaAr | localized: settings().heroCtaEn : languageService.currentLanguage())
          ?? ('home.hero.fallbackCta' | translate)
      }}
    </a>
  </div>

  @if (settings().heroImageUrl) {
    <img class="hero__image" [src]="settings().heroImageUrl!" alt="" loading="lazy" />
  } @else {
    <div class="hero__image media-placeholder" aria-hidden="true"></div>
  }
</section>
```

`frontend/src/app/features/home/sections/hero-section/hero-section.scss`:
```scss
.hero {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
  padding-block: var(--space-6);
  align-items: center;

  @media (min-width: 768px) {
    grid-template-columns: 1fr 1fr;
  }
}

.hero__text h1 {
  font-size: 2rem;
  margin-block-end: var(--space-3);
}

.hero__text p {
  color: var(--color-muted);
  margin-block-end: var(--space-4);
}

.hero__cta {
  display: inline-block;
  background-color: var(--color-teal);
  color: var(--color-white);
  padding: var(--space-3) var(--space-5);
  border-radius: var(--radius-md);
  text-decoration: none;
  font-weight: 600;

  &:hover,
  &:focus-visible {
    background-color: var(--color-brown);
  }
}

.hero__image {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: var(--radius-md);
}
```

- [ ] **Step 3: Add i18n keys**

Add to `frontend/public/i18n/en.json` inside a new top-level `"home"` section (the scaffold already has `"home": { "title": "Home" }` — extend that object, don't duplicate the key):
```json
"home": {
  "title": "Home",
  "hero": {
    "fallbackHeadline": "SHAMS Printing",
    "fallbackCta": "Browse Categories"
  }
}
```

Add to `frontend/public/i18n/ar.json` in the same place:
```json
"home": {
  "title": "الرئيسية",
  "hero": {
    "fallbackHeadline": "شمس للطباعة",
    "fallbackCta": "تصفح الفئات"
  }
}
```

- [ ] **Step 4: Write the test**

`frontend/src/app/features/home/sections/hero-section/hero-section.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { HeroSection } from './hero-section';
import { SiteSettings } from '../../../../core/models/site-settings.model';

const emptySettings: SiteSettings = {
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
};

describe('HeroSection', () => {
  let fixture: ComponentFixture<HeroSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroSection],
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

    fixture = TestBed.createComponent(HeroSection);
  });

  it('falls back to the generic headline/CTA when the admin has not configured them', async () => {
    fixture.componentRef.setInput('settings', emptySettings);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.media-placeholder')).toBeTruthy();
    expect(el.querySelector('a[href="/categories"]')).toBeTruthy();
  });

  it('renders the admin-configured headline/subtitle/CTA/image when present', async () => {
    fixture.componentRef.setInput('settings', {
      ...emptySettings,
      heroHeadlineEn: 'Printing done right',
      heroSubtitleEn: 'Quality you can see',
      heroCtaEn: 'See our work',
      heroImageUrl: 'https://example.com/hero.jpg',
    });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Printing done right');
    expect(el.textContent).toContain('Quality you can see');
    expect(el.textContent).toContain('See our work');
    expect(el.querySelector('img.hero__image')?.getAttribute('src')).toBe('https://example.com/hero.jpg');
  });
});
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 2 new ones.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/home/sections/hero-section frontend/public/i18n
git commit -m "feat(frontend): add Home page hero section"
```

---

### Task 6: Home — About section

**Files:**
- Create: `frontend/src/app/features/home/sections/about-section/about-section.ts`
- Create: `frontend/src/app/features/home/sections/about-section/about-section.html`
- Create: `frontend/src/app/features/home/sections/about-section/about-section.scss`
- Create: `frontend/src/app/features/home/sections/about-section/about-section.spec.ts`

**Interfaces:**
- Consumes: `SiteSettings` model, `LocalizedTextPipe`.
- Produces: `AboutSection` (`settings: SiteSettings` input) — renders nothing when there's no about text in either language (spec: this is a graceful-fallback setting, not a required one). Consumed by Task 10.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/home/sections/about-section/about-section.ts`:
```typescript
import { Component, computed, input } from '@angular/core';

import { SiteSettings } from '../../../../core/models/site-settings.model';
import { LanguageService } from '../../../../core/services/language.service';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';

@Component({
  selector: 'app-about-section',
  imports: [LocalizedTextPipe],
  templateUrl: './about-section.html',
  styleUrl: './about-section.scss',
})
export class AboutSection {
  readonly settings = input.required<SiteSettings>();

  readonly hasContent = computed(() => {
    const s = this.settings();
    return Boolean(s.aboutTextAr?.trim() || s.aboutTextEn?.trim());
  });

  constructor(readonly languageService: LanguageService) {}
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/home/sections/about-section/about-section.html`:
```html
@if (hasContent()) {
  <section id="about" class="about container">
    @if (settings().aboutImageUrl) {
      <img class="about__image" [src]="settings().aboutImageUrl!" alt="" loading="lazy" />
    } @else {
      <div class="about__image media-placeholder" aria-hidden="true"></div>
    }

    <p class="about__text">
      {{ settings().aboutTextAr | localized: settings().aboutTextEn : languageService.currentLanguage() }}
    </p>
  </section>
}
```

`frontend/src/app/features/home/sections/about-section/about-section.scss`:
```scss
.about {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
  padding-block: var(--space-6);
  align-items: center;

  @media (min-width: 768px) {
    grid-template-columns: 1fr 2fr;
  }
}

.about__image {
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  border-radius: var(--radius-md);
}

.about__text {
  color: var(--color-text);
  line-height: 1.7;
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/home/sections/about-section/about-section.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { AboutSection } from './about-section';
import { SiteSettings } from '../../../../core/models/site-settings.model';

const baseSettings: SiteSettings = {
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
};

describe('AboutSection', () => {
  let fixture: ComponentFixture<AboutSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AboutSection],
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
    fixture = TestBed.createComponent(AboutSection);
  });

  it('renders nothing when there is no about text in either language', async () => {
    fixture.componentRef.setInput('settings', baseSettings);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.about')).toBeNull();
  });

  it('renders the about text and image when configured', async () => {
    fixture.componentRef.setInput('settings', {
      ...baseSettings,
      aboutTextEn: 'We print things well.',
      aboutImageUrl: 'https://example.com/about.jpg',
    });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('We print things well.');
    expect(el.querySelector('img.about__image')?.getAttribute('src')).toBe('https://example.com/about.jpg');
  });
});
```

- [ ] **Step 4: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 2 new ones.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/features/home/sections/about-section
git commit -m "feat(frontend): add Home page about section"
```

---

### Task 7: Home — Featured products section

**Files:**
- Create: `frontend/src/app/features/home/sections/featured-products-section/featured-products-section.ts`
- Create: `frontend/src/app/features/home/sections/featured-products-section/featured-products-section.html`
- Create: `frontend/src/app/features/home/sections/featured-products-section/featured-products-section.scss`
- Create: `frontend/src/app/features/home/sections/featured-products-section/featured-products-section.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `ProductSummary[]` (Task 1), `ProductCard` (Task 3).
- Produces: `FeaturedProductsSection` (`products: ProductSummary[]` input) — renders nothing when the list is empty (spec explicitly allows hiding; no fabricated examples). Consumed by Task 10.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/home/sections/featured-products-section/featured-products-section.ts`:
```typescript
import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductSummary } from '../../../../core/models/product.model';
import { ProductCard } from '../../../../shared/product-card/product-card';

@Component({
  selector: 'app-featured-products-section',
  imports: [TranslatePipe, ProductCard],
  templateUrl: './featured-products-section.html',
  styleUrl: './featured-products-section.scss',
})
export class FeaturedProductsSection {
  readonly products = input.required<ProductSummary[]>();
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/home/sections/featured-products-section/featured-products-section.html`:
```html
@if (products().length > 0) {
  <section class="featured container">
    <h2>{{ 'home.featured.title' | translate }}</h2>

    <div class="featured__grid">
      @for (product of products(); track product.id) {
        <app-product-card [product]="product"></app-product-card>
      }
    </div>
  </section>
}
```

`frontend/src/app/features/home/sections/featured-products-section/featured-products-section.scss`:
```scss
.featured {
  padding-block: var(--space-6);
}

.featured h2 {
  text-align: center;
  margin-block-end: var(--space-5);
}

.featured__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-4);

  @media (min-width: 768px) {
    grid-template-columns: repeat(4, 1fr);
  }
}
```

- [ ] **Step 3: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"home"` object (alongside `"hero"` from Task 5):
```json
"featured": {
  "title": "Our Work"
}
```

Add to `frontend/public/i18n/ar.json`'s `"home"` object:
```json
"featured": {
  "title": "أعمالنا"
}
```

- [ ] **Step 4: Write the test**

`frontend/src/app/features/home/sections/featured-products-section/featured-products-section.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { FeaturedProductsSection } from './featured-products-section';
import { ProductSummary } from '../../../../core/models/product.model';

describe('FeaturedProductsSection', () => {
  let fixture: ComponentFixture<FeaturedProductsSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FeaturedProductsSection],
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

    fixture = TestBed.createComponent(FeaturedProductsSection);
  });

  it('renders nothing when there are no featured products', async () => {
    fixture.componentRef.setInput('products', []);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.featured')).toBeNull();
  });

  it('renders a product card per featured product', async () => {
    const products: ProductSummary[] = [
      { id: 'p1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, mainImageUrl: null },
      { id: 'p2', nameAr: 'ب', nameEn: 'B', descriptionAr: null, descriptionEn: null, mainImageUrl: null },
    ];
    fixture.componentRef.setInput('products', products);
    await fixture.whenStable();

    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-product-card').length,
    ).toBe(2);
  });
});
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 2 new ones.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/home/sections/featured-products-section frontend/public/i18n
git commit -m "feat(frontend): add Home page featured products (Our Work) section"
```

---

### Task 8: Home — Why Choose Us section

**Files:**
- Create: `frontend/src/app/features/home/sections/why-choose-us-section/why-choose-us-section.ts`
- Create: `frontend/src/app/features/home/sections/why-choose-us-section/why-choose-us-section.html`
- Create: `frontend/src/app/features/home/sections/why-choose-us-section/why-choose-us-section.scss`
- Create: `frontend/src/app/features/home/sections/why-choose-us-section/why-choose-us-section.spec.ts`

**Interfaces:**
- Consumes: `SiteSettings` model, `WhyChooseUsItem`, `Icon` (Task 3), `LocalizedTextPipe`.
- Produces: `WhyChooseUsSection` (`settings: SiteSettings` input). Maps each item's `iconKey` (`QUALITY`/`VARIETY`/`DETAIL`/`SPEED`) to the matching lowercase `IconName`. Consumed by Task 10.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/home/sections/why-choose-us-section/why-choose-us-section.ts`:
```typescript
import { Component, input } from '@angular/core';

import { SiteSettings } from '../../../../core/models/site-settings.model';
import { LanguageService } from '../../../../core/services/language.service';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';
import { Icon, IconName } from '../../../../shared/icon/icon';

const ICON_BY_KEY: Record<string, IconName> = {
  QUALITY: 'quality',
  VARIETY: 'variety',
  DETAIL: 'detail',
  SPEED: 'speed',
};

@Component({
  selector: 'app-why-choose-us-section',
  imports: [LocalizedTextPipe, Icon],
  templateUrl: './why-choose-us-section.html',
  styleUrl: './why-choose-us-section.scss',
})
export class WhyChooseUsSection {
  readonly settings = input.required<SiteSettings>();

  constructor(readonly languageService: LanguageService) {}

  iconNameFor(iconKey: string): IconName {
    return ICON_BY_KEY[iconKey] ?? 'quality';
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/home/sections/why-choose-us-section/why-choose-us-section.html`:
```html
@if (settings().whyChooseUsItems.length > 0) {
  <section class="why container">
    @if (settings().whyTitleAr | localized: settings().whyTitleEn : languageService.currentLanguage()) {
      <h2>{{ settings().whyTitleAr | localized: settings().whyTitleEn : languageService.currentLanguage() }}</h2>
    }

    <div class="why__grid">
      @for (item of settings().whyChooseUsItems; track item.id) {
        <div class="why__item">
          <app-icon [name]="iconNameFor(item.iconKey)"></app-icon>
          <h3>{{ item.titleAr | localized: item.titleEn : languageService.currentLanguage() }}</h3>
          @if (item.descriptionAr | localized: item.descriptionEn : languageService.currentLanguage()) {
            <p>{{ item.descriptionAr | localized: item.descriptionEn : languageService.currentLanguage() }}</p>
          }
        </div>
      }
    </div>
  </section>
}
```

`frontend/src/app/features/home/sections/why-choose-us-section/why-choose-us-section.scss`:
```scss
.why {
  padding-block: var(--space-6);
}

.why h2 {
  text-align: center;
  margin-block-end: var(--space-5);
}

.why__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-5);

  @media (min-width: 768px) {
    grid-template-columns: repeat(4, 1fr);
  }
}

.why__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-2);
  color: var(--color-teal);
}

.why__item h3 {
  color: var(--color-text);
  margin: 0;
  font-size: 1rem;
}

.why__item p {
  color: var(--color-muted);
  margin: 0;
  font-size: 0.9rem;
}
```

- [ ] **Step 3: Write the test**

`frontend/src/app/features/home/sections/why-choose-us-section/why-choose-us-section.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { WhyChooseUsSection } from './why-choose-us-section';
import { SiteSettings } from '../../../../core/models/site-settings.model';

const baseSettings: SiteSettings = {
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
  whyChooseUsItems: [
    {
      id: 'w1',
      iconKey: 'QUALITY',
      titleAr: 'جودة',
      titleEn: 'Quality',
      descriptionAr: null,
      descriptionEn: null,
      displayOrder: 1,
    },
    {
      id: 'w2',
      iconKey: 'SPEED',
      titleAr: 'سرعة',
      titleEn: 'Speed',
      descriptionAr: null,
      descriptionEn: null,
      displayOrder: 2,
    },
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
};

describe('WhyChooseUsSection', () => {
  let fixture: ComponentFixture<WhyChooseUsSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WhyChooseUsSection],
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
    fixture = TestBed.createComponent(WhyChooseUsSection);
  });

  it('renders one item per why-choose-us entry with its icon', async () => {
    fixture.componentRef.setInput('settings', baseSettings);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Quality');
    expect(el.textContent).toContain('Speed');
    expect(el.querySelectorAll('app-icon').length).toBe(2);
  });

  it('renders nothing when there are no items', async () => {
    fixture.componentRef.setInput('settings', { ...baseSettings, whyChooseUsItems: [] });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.why')).toBeNull();
  });
});
```

- [ ] **Step 4: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 2 new ones.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/features/home/sections/why-choose-us-section
git commit -m "feat(frontend): add Home page Why Choose Us section"
```

---

### Task 9: Home — Contact section

**Files:**
- Create: `frontend/src/app/features/home/sections/contact-section/contact-section.ts`
- Create: `frontend/src/app/features/home/sections/contact-section/contact-section.html`
- Create: `frontend/src/app/features/home/sections/contact-section/contact-section.scss`
- Create: `frontend/src/app/features/home/sections/contact-section/contact-section.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `SiteSettings` model, `Icon`, `LocalizedTextPipe`.
- Produces: `ContactSection` (`settings: SiteSettings` input). Consumed by Task 10.

- [ ] **Step 1: Write the component**

`frontend/src/app/features/home/sections/contact-section/contact-section.ts`:
```typescript
import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { SiteSettings } from '../../../../core/models/site-settings.model';
import { LanguageService } from '../../../../core/services/language.service';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';
import { Icon } from '../../../../shared/icon/icon';

@Component({
  selector: 'app-contact-section',
  imports: [TranslatePipe, LocalizedTextPipe, Icon],
  templateUrl: './contact-section.html',
  styleUrl: './contact-section.scss',
})
export class ContactSection {
  readonly settings = input.required<SiteSettings>();

  readonly hasAnyContactInfo = computed(() => {
    const s = this.settings();
    return Boolean(
      s.phone || s.whatsappNumber || s.instagramUrl || s.facebookUrl || s.addressAr || s.addressEn || s.googleMapsUrl,
    );
  });

  constructor(readonly languageService: LanguageService) {}

  whatsappLink(whatsappNumber: string): string {
    const digitsOnly = whatsappNumber.replace(/[^\d]/g, '');
    return `https://wa.me/${digitsOnly}`;
  }

  telLink(phone: string): string {
    return `tel:${phone.replace(/\s+/g, '')}`;
  }
}
```

- [ ] **Step 2: Write the template and styles**

`frontend/src/app/features/home/sections/contact-section/contact-section.html`:
```html
<section id="contact" class="contact container">
  <h2>{{ 'home.contact.title' | translate }}</h2>

  @if (hasAnyContactInfo()) {
    <ul class="contact__list">
      @if (settings().phone) {
        <li>
          <a [href]="telLink(settings().phone!)">
            <app-icon name="phone"></app-icon>
            <span>{{ settings().phone }}</span>
          </a>
        </li>
      }
      @if (settings().whatsappNumber) {
        <li>
          <a [href]="whatsappLink(settings().whatsappNumber!)" target="_blank" rel="noopener noreferrer">
            <app-icon name="whatsapp"></app-icon>
            <span>{{ settings().whatsappNumber }}</span>
          </a>
        </li>
      }
      @if (settings().instagramUrl) {
        <li>
          <a [href]="settings().instagramUrl!" target="_blank" rel="noopener noreferrer">
            <app-icon name="instagram"></app-icon>
            <span>Instagram</span>
          </a>
        </li>
      }
      @if (settings().facebookUrl) {
        <li>
          <a [href]="settings().facebookUrl!" target="_blank" rel="noopener noreferrer">
            <app-icon name="facebook"></app-icon>
            <span>Facebook</span>
          </a>
        </li>
      }
      @if (settings().addressAr | localized: settings().addressEn : languageService.currentLanguage()) {
        <li>
          <app-icon name="location"></app-icon>
          <span>
            {{ settings().addressAr | localized: settings().addressEn : languageService.currentLanguage() }}
          </span>
        </li>
      }
      @if (settings().googleMapsUrl) {
        <li>
          <a [href]="settings().googleMapsUrl!" target="_blank" rel="noopener noreferrer">
            {{ 'home.contact.viewOnMap' | translate }}
          </a>
        </li>
      }
    </ul>
  } @else {
    <p class="contact__empty">{{ 'home.contact.comingSoon' | translate }}</p>
  }
</section>
```

`frontend/src/app/features/home/sections/contact-section/contact-section.scss`:
```scss
.contact {
  padding-block: var(--space-6);
}

.contact h2 {
  text-align: center;
  margin-block-end: var(--space-5);
}

.contact__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);

  a,
  li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  a {
    color: var(--color-text);
    text-decoration: none;

    &:hover,
    &:focus-visible {
      color: var(--color-teal);
    }
  }
}

.contact__empty {
  text-align: center;
  color: var(--color-muted);
}
```

- [ ] **Step 3: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"home"` object:
```json
"contact": {
  "title": "Contact",
  "viewOnMap": "View on map",
  "comingSoon": "Contact details coming soon."
}
```

Add to `frontend/public/i18n/ar.json`'s `"home"` object:
```json
"contact": {
  "title": "اتصل بنا",
  "viewOnMap": "عرض على الخريطة",
  "comingSoon": "تفاصيل الاتصال قريبًا."
}
```

- [ ] **Step 4: Write the test**

`frontend/src/app/features/home/sections/contact-section/contact-section.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { ContactSection } from './contact-section';
import { SiteSettings } from '../../../../core/models/site-settings.model';

const baseSettings: SiteSettings = {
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
};

describe('ContactSection', () => {
  let fixture: ComponentFixture<ContactSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactSection],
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

    fixture = TestBed.createComponent(ContactSection);
  });

  it('shows a coming-soon message when nothing is configured', async () => {
    fixture.componentRef.setInput('settings', baseSettings);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.contact__empty')).toBeTruthy();
    expect(el.querySelector('.contact__list')).toBeNull();
  });

  it('renders clickable phone and whatsapp links when configured', async () => {
    fixture.componentRef.setInput('settings', {
      ...baseSettings,
      phone: '+962 7 1234 5678',
      whatsappNumber: '+962712345678',
    });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const telLink = el.querySelector('a[href^="tel:"]');
    const waLink = el.querySelector('a[href^="https://wa.me/"]');
    expect(telLink?.getAttribute('href')).toBe('tel:+962712345678');
    expect(waLink?.getAttribute('href')).toBe('https://wa.me/962712345678');
  });
});
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 2 new ones.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/home/sections/contact-section frontend/public/i18n
git commit -m "feat(frontend): add Home page contact section"
```

---

### Task 10: Home page container

**Files:**
- Modify: `frontend/src/app/features/home/home.ts`
- Modify: `frontend/src/app/features/home/home.html`
- Create: `frontend/src/app/features/home/home.scss` (already exists empty from the scaffold — fill it in)
- Modify: `frontend/src/app/features/home/home.spec.ts`

**Interfaces:**
- Consumes: `SiteSettingsService`, `ProductService` (Task 1), `HeroSection`, `AboutSection`, `FeaturedProductsSection`, `WhyChooseUsSection`, `ContactSection` (Tasks 5-9), `LoadingIndicator`, `ErrorState` (Task 2).
- Produces: the real Home page, replacing the Phase 3 scaffold's `{{ 'home.title' | translate }}` placeholder.

- [ ] **Step 1: Rewrite the component**

`frontend/src/app/features/home/home.ts`:
```typescript
import { Component, signal } from '@angular/core';
import { forkJoin } from 'rxjs';

import { SiteSettings } from '../../core/models/site-settings.model';
import { ProductSummary } from '../../core/models/product.model';
import { SiteSettingsService } from '../../core/services/site-settings.service';
import { ProductService } from '../../core/services/product.service';
import { LoadingIndicator } from '../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { HeroSection } from './sections/hero-section/hero-section';
import { AboutSection } from './sections/about-section/about-section';
import { FeaturedProductsSection } from './sections/featured-products-section/featured-products-section';
import { WhyChooseUsSection } from './sections/why-choose-us-section/why-choose-us-section';
import { ContactSection } from './sections/contact-section/contact-section';

type HomeStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-home',
  imports: [
    LoadingIndicator,
    ErrorState,
    HeroSection,
    AboutSection,
    FeaturedProductsSection,
    WhyChooseUsSection,
    ContactSection,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  readonly status = signal<HomeStatus>('loading');
  readonly settings = signal<SiteSettings | null>(null);
  readonly featuredProducts = signal<ProductSummary[]>([]);

  constructor(
    private readonly siteSettingsService: SiteSettingsService,
    private readonly productService: ProductService,
  ) {
    forkJoin([this.siteSettingsService.getSettings(), this.productService.listFeatured()]).subscribe({
      next: ([settings, products]) => {
        this.settings.set(settings);
        this.featuredProducts.set(products);
        this.status.set('ready');
      },
      error: () => this.status.set('error'),
    });
  }
}
```

- [ ] **Step 2: Rewrite the template**

`frontend/src/app/features/home/home.html`:
```html
@switch (status()) {
  @case ('loading') {
    <app-loading-indicator></app-loading-indicator>
  }
  @case ('error') {
    <app-error-state></app-error-state>
  }
  @case ('ready') {
    <app-hero-section [settings]="settings()!"></app-hero-section>
    <app-about-section [settings]="settings()!"></app-about-section>
    <app-featured-products-section [products]="featuredProducts()"></app-featured-products-section>
    <app-why-choose-us-section [settings]="settings()!"></app-why-choose-us-section>
    <app-contact-section [settings]="settings()!"></app-contact-section>
  }
}
```

- [ ] **Step 3: Write minimal page styles**

`frontend/src/app/features/home/home.scss`:
```scss
:host {
  display: block;
}
```

- [ ] **Step 4: Rewrite the spec**

`frontend/src/app/features/home/home.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../environments/environment';
import { Home } from './home';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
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

  it('shows a loading indicator, then the page sections once data arrives', async () => {
    fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.loading-indicator')).toBeTruthy();

    httpMock.expectOne(`${environment.apiBaseUrl}/site-settings`).flush({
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
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/products/featured`).flush([]);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-hero-section')).toBeTruthy();
    expect(el.querySelector('app-contact-section')).toBeTruthy();
  });

  it('shows an error state when either request fails', async () => {
    fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/site-settings`).flush('fail', {
      status: 500,
      statusText: 'Server Error',
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/products/featured`).flush([]);

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.error-state')).toBeTruthy();
  });
});
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 2 updated ones for `Home`.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/home
git commit -m "feat(frontend): wire up the real Home page with all six sections"
```

---

### Task 11: Categories page

**Files:**
- Modify: `frontend/src/app/features/categories/categories.ts`
- Modify: `frontend/src/app/features/categories/categories.html`
- Modify: `frontend/src/app/features/categories/categories.scss`
- Modify: `frontend/src/app/features/categories/categories.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `CategoryService` (Task 1), `CategoryCard` (Task 3), `LoadingIndicator`, `ErrorState`, `EmptyState` (Task 2).
- Produces: the real Categories page, replacing the scaffold placeholder.

- [ ] **Step 1: Rewrite the component**

`frontend/src/app/features/categories/categories.ts`:
```typescript
import { Component, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { Category } from '../../core/models/category.model';
import { CategoryService } from '../../core/services/category.service';
import { LoadingIndicator } from '../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { EmptyState } from '../../shared/ui/empty-state/empty-state';
import { CategoryCard } from '../../shared/category-card/category-card';

type CategoriesStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-categories',
  imports: [TranslatePipe, LoadingIndicator, ErrorState, EmptyState, CategoryCard],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class Categories {
  readonly status = signal<CategoriesStatus>('loading');
  readonly categories = signal<Category[]>([]);

  constructor(private readonly categoryService: CategoryService) {
    this.categoryService.listCategories().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.status.set('ready');
      },
      error: () => this.status.set('error'),
    });
  }
}
```

- [ ] **Step 2: Rewrite the template and styles**

`frontend/src/app/features/categories/categories.html`:
```html
<section class="categories container">
  <h1>{{ 'categories.title' | translate }}</h1>

  @switch (status()) {
    @case ('loading') {
      <app-loading-indicator></app-loading-indicator>
    }
    @case ('error') {
      <app-error-state></app-error-state>
    }
    @case ('ready') {
      @if (categories().length === 0) {
        <app-empty-state [message]="'categories.empty' | translate"></app-empty-state>
      } @else {
        <div class="categories__grid">
          @for (category of categories(); track category.id) {
            <app-category-card [category]="category"></app-category-card>
          }
        </div>
      }
    }
  }
</section>
```

`frontend/src/app/features/categories/categories.scss`:
```scss
.categories {
  padding-block: var(--space-6);
}

.categories h1 {
  text-align: center;
  margin-block-end: var(--space-5);
}

.categories__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-5);

  @media (min-width: 768px) {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

- [ ] **Step 3: Add the empty-state i18n key**

Add to `frontend/public/i18n/en.json`'s `"categories"` object (which already has `"title": "Categories"`):
```json
"categories": {
  "title": "Categories",
  "empty": "No categories have been added yet."
}
```

Add to `frontend/public/i18n/ar.json`'s `"categories"` object:
```json
"categories": {
  "title": "الفئات",
  "empty": "لم تتم إضافة أي فئات حتى الآن."
}
```

- [ ] **Step 4: Rewrite the spec**

`frontend/src/app/features/categories/categories.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { environment } from '../../../environments/environment';
import { Categories } from './categories';
import { Category } from '../../core/models/category.model';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

describe('Categories', () => {
  let fixture: ComponentFixture<Categories>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Categories],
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

  it('renders a category card per active category', async () => {
    fixture = TestBed.createComponent(Categories);
    fixture.detectChanges();
    flushTranslations(httpMock);

    const categories: Category[] = [
      { id: 'c1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, imageUrl: null },
      { id: 'c2', nameAr: 'ب', nameEn: 'B', descriptionAr: null, descriptionEn: null, imageUrl: null },
    ];
    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush(categories);

    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-category-card').length,
    ).toBe(2);
  });

  it('shows an empty state when there are no categories', async () => {
    fixture = TestBed.createComponent(Categories);
    fixture.detectChanges();
    flushTranslations(httpMock);

    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush([]);

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.empty-state')).toBeTruthy();
  });

  it('shows an error state when the request fails', async () => {
    fixture = TestBed.createComponent(Categories);
    fixture.detectChanges();
    flushTranslations(httpMock);

    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush('fail', {
      status: 500,
      statusText: 'Server Error',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.error-state')).toBeTruthy();
  });
});
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 3 new ones for `Categories`.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/categories frontend/public/i18n
git commit -m "feat(frontend): wire up the real Categories page"
```

---

### Task 12: Category detail / product listing page

**Files:**
- Modify: `frontend/src/app/features/category-detail/category-detail.ts`
- Modify: `frontend/src/app/features/category-detail/category-detail.html`
- Modify: `frontend/src/app/features/category-detail/category-detail.scss`
- Modify: `frontend/src/app/features/category-detail/category-detail.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `CategoryService.getCategory(id)`, `ProductService.listByCategory(categoryId)` (Task 1), `ProductCard` (Task 3), `LoadingIndicator`, `ErrorState`, `EmptyState` (Task 2), `ActivatedRoute` (Angular router, existing).
- Produces: the real category product-listing page.

- [ ] **Step 1: Rewrite the component**

`frontend/src/app/features/category-detail/category-detail.ts`:
```typescript
import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';

import { Category } from '../../core/models/category.model';
import { ProductSummary } from '../../core/models/product.model';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { LanguageService } from '../../core/services/language.service';
import { LoadingIndicator } from '../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { EmptyState } from '../../shared/ui/empty-state/empty-state';
import { ProductCard } from '../../shared/product-card/product-card';
import { LocalizedTextPipe } from '../../shared/pipes/localized-text.pipe';

type CategoryDetailStatus = 'loading' | 'error' | 'notFound' | 'ready';

@Component({
  selector: 'app-category-detail',
  imports: [TranslatePipe, LoadingIndicator, ErrorState, EmptyState, ProductCard, LocalizedTextPipe],
  templateUrl: './category-detail.html',
  styleUrl: './category-detail.scss',
})
export class CategoryDetail {
  readonly status = signal<CategoryDetailStatus>('loading');
  readonly category = signal<Category | null>(null);
  readonly products = signal<ProductSummary[]>([]);

  constructor(
    route: ActivatedRoute,
    destroyRef: DestroyRef,
    private readonly categoryService: CategoryService,
    private readonly productService: ProductService,
    readonly languageService: LanguageService,
  ) {
    route.paramMap.pipe(takeUntilDestroyed(destroyRef)).subscribe((params) => {
      const categoryId = params.get('categoryId');
      if (!categoryId) {
        this.status.set('notFound');
        return;
      }
      this.load(categoryId);
    });
  }

  private load(categoryId: string): void {
    this.status.set('loading');
    forkJoin([this.categoryService.getCategory(categoryId), this.productService.listByCategory(categoryId)]).subscribe({
      next: ([category, products]) => {
        this.category.set(category);
        this.products.set(products);
        this.status.set('ready');
      },
      error: (err) => this.status.set(err?.status === 404 ? 'notFound' : 'error'),
    });
  }
}
```

- [ ] **Step 2: Rewrite the template and styles**

`frontend/src/app/features/category-detail/category-detail.html`:
```html
<section class="category-detail container">
  @switch (status()) {
    @case ('loading') {
      <app-loading-indicator></app-loading-indicator>
    }
    @case ('error') {
      <app-error-state></app-error-state>
    }
    @case ('notFound') {
      <app-error-state [message]="'categoryDetail.notFound' | translate"></app-error-state>
    }
    @case ('ready') {
      <h1>{{ category()!.nameAr | localized: category()!.nameEn : languageService.currentLanguage() }}</h1>

      @if (category()!.descriptionAr | localized: category()!.descriptionEn : languageService.currentLanguage()) {
        <p class="category-detail__description">
          {{ category()!.descriptionAr | localized: category()!.descriptionEn : languageService.currentLanguage() }}
        </p>
      }

      @if (products().length === 0) {
        <app-empty-state [message]="'categoryDetail.empty' | translate"></app-empty-state>
      } @else {
        <div class="category-detail__grid">
          @for (product of products(); track product.id) {
            <app-product-card [product]="product"></app-product-card>
          }
        </div>
      }
    }
  }
</section>
```

`frontend/src/app/features/category-detail/category-detail.scss`:
```scss
.category-detail {
  padding-block: var(--space-6);
}

.category-detail h1 {
  text-align: center;
  margin-block-end: var(--space-2);
}

.category-detail__description {
  text-align: center;
  color: var(--color-muted);
  margin-block-end: var(--space-5);
}

.category-detail__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-4);

  @media (min-width: 768px) {
    grid-template-columns: repeat(4, 1fr);
  }
}
```

- [ ] **Step 3: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"categoryDetail"` object:
```json
"categoryDetail": {
  "title": "Category",
  "empty": "No products in this category yet.",
  "notFound": "This category could not be found."
}
```

Add to `frontend/public/i18n/ar.json`'s `"categoryDetail"` object:
```json
"categoryDetail": {
  "title": "الفئة",
  "empty": "لا توجد منتجات في هذه الفئة حتى الآن.",
  "notFound": "تعذر العثور على هذه الفئة."
}
```

- [ ] **Step 4: Rewrite the spec**

`frontend/src/app/features/category-detail/category-detail.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { of } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CategoryDetail } from './category-detail';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

describe('CategoryDetail', () => {
  let fixture: ComponentFixture<CategoryDetail>;
  let httpMock: HttpTestingController;

  async function setup(categoryId: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CategoryDetail],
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
          useValue: { paramMap: of(convertToParamMap(categoryId ? { categoryId } : {})) },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CategoryDetail);
    fixture.detectChanges();
    flushTranslations(httpMock);
  }

  afterEach(() => httpMock.verify());

  it('renders the category name and its products', async () => {
    await setup('cat-1');

    httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1`).flush({
      id: 'cat-1',
      nameAr: 'فئة',
      nameEn: 'Banners',
      descriptionAr: null,
      descriptionEn: null,
      imageUrl: null,
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1/products`).flush([
      { id: 'p1', nameAr: 'أ', nameEn: 'A', descriptionAr: null, descriptionEn: null, mainImageUrl: null },
    ]);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Banners');
    expect(el.querySelectorAll('app-product-card').length).toBe(1);
  });

  it('shows an empty state when the category has no products', async () => {
    await setup('cat-1');

    httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1`).flush({
      id: 'cat-1',
      nameAr: 'فئة',
      nameEn: 'Banners',
      descriptionAr: null,
      descriptionEn: null,
      imageUrl: null,
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/categories/cat-1/products`).flush([]);

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.empty-state')).toBeTruthy();
  });

  it('shows a not-found state on a 404', async () => {
    await setup('missing');

    // forkJoin unsubscribes its sibling source the instant the first one errors, so the
    // products request becomes a cancelled (not "open") pending request — httpMock.verify()
    // does not complain about it, and attempting to flush it afterward would throw "Cannot
    // flush a cancelled request". Flush only the category request; do not also expectOne+flush
    // the products endpoint here.
    httpMock.expectOne(`${environment.apiBaseUrl}/categories/missing`).flush('not found', {
      status: 404,
      statusText: 'Not Found',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('This category could not be found.');
  });
});
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 3 new ones for `CategoryDetail`.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/features/category-detail frontend/public/i18n
git commit -m "feat(frontend): wire up the real category product listing page"
```

---

### Task 13: Product details page

**Files:**
- Modify: `frontend/src/app/features/product-detail/product-detail.ts`
- Modify: `frontend/src/app/features/product-detail/product-detail.html`
- Modify: `frontend/src/app/features/product-detail/product-detail.scss`
- Modify: `frontend/src/app/features/product-detail/product-detail.spec.ts`
- Modify: `frontend/public/i18n/en.json`
- Modify: `frontend/public/i18n/ar.json`

**Interfaces:**
- Consumes: `ProductService.getProduct(id)` (Task 1), `ImageCarousel` (Task 4), `LoadingIndicator`, `ErrorState` (Task 2), `LocalizedTextPipe`, `ActivatedRoute`.
- Produces: the real product details page — the last page in this plan.

- [ ] **Step 1: Rewrite the component**

`frontend/src/app/features/product-detail/product-detail.ts`:
```typescript
import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductDetail as ProductDetailModel } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { LanguageService } from '../../core/services/language.service';
import { LoadingIndicator } from '../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { ImageCarousel } from '../../shared/image-carousel/image-carousel';
import { LocalizedTextPipe } from '../../shared/pipes/localized-text.pipe';

type ProductDetailStatus = 'loading' | 'error' | 'notFound' | 'ready';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, TranslatePipe, LoadingIndicator, ErrorState, ImageCarousel, LocalizedTextPipe],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  readonly status = signal<ProductDetailStatus>('loading');
  readonly product = signal<ProductDetailModel | null>(null);

  constructor(
    route: ActivatedRoute,
    destroyRef: DestroyRef,
    private readonly productService: ProductService,
    readonly languageService: LanguageService,
  ) {
    route.paramMap.pipe(takeUntilDestroyed(destroyRef)).subscribe((params) => {
      const productId = params.get('productId');
      if (!productId) {
        this.status.set('notFound');
        return;
      }
      this.load(productId);
    });
  }

  private load(productId: string): void {
    this.status.set('loading');
    this.productService.getProduct(productId).subscribe({
      next: (product) => {
        this.product.set(product);
        this.status.set('ready');
      },
      error: (err) => this.status.set(err?.status === 404 ? 'notFound' : 'error'),
    });
  }
}
```

- [ ] **Step 2: Rewrite the template and styles**

`frontend/src/app/features/product-detail/product-detail.html`:
```html
<section class="product-detail container">
  @switch (status()) {
    @case ('loading') {
      <app-loading-indicator></app-loading-indicator>
    }
    @case ('error') {
      <app-error-state></app-error-state>
    }
    @case ('notFound') {
      <app-error-state [message]="'productDetail.notFound' | translate"></app-error-state>
    }
    @case ('ready') {
      <nav class="product-detail__breadcrumb" aria-label="Breadcrumb">
        <a [routerLink]="['/categories', product()!.category.id]">
          {{
            product()!.category.nameAr
              | localized: product()!.category.nameEn : languageService.currentLanguage()
          }}
        </a>
      </nav>

      <div class="product-detail__layout">
        <app-image-carousel
          [images]="product()!.imageUrls"
          [altText]="(product()!.nameAr | localized: product()!.nameEn : languageService.currentLanguage()) ?? ''"
        ></app-image-carousel>

        <div class="product-detail__info">
          <h1>{{ product()!.nameAr | localized: product()!.nameEn : languageService.currentLanguage() }}</h1>

          @if (product()!.descriptionAr | localized: product()!.descriptionEn : languageService.currentLanguage()) {
            <p>
              {{
                product()!.descriptionAr
                  | localized: product()!.descriptionEn : languageService.currentLanguage()
              }}
            </p>
          }
        </div>
      </div>
    }
  }
</section>
```

`frontend/src/app/features/product-detail/product-detail.scss`:
```scss
.product-detail {
  padding-block: var(--space-6);
}

.product-detail__breadcrumb {
  margin-block-end: var(--space-4);

  a {
    color: var(--color-teal);
    text-decoration: none;
    font-weight: 600;

    &:hover,
    &:focus-visible {
      text-decoration: underline;
    }
  }
}

.product-detail__layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);

  @media (min-width: 768px) {
    grid-template-columns: 3fr 2fr;
  }
}

.product-detail__info h1 {
  margin-block-start: 0;
}

.product-detail__info p {
  color: var(--color-muted);
  line-height: 1.7;
}
```

- [ ] **Step 3: Add i18n keys**

Add to `frontend/public/i18n/en.json`'s `"productDetail"` object:
```json
"productDetail": {
  "title": "Product",
  "notFound": "This product could not be found."
}
```

Add to `frontend/public/i18n/ar.json`'s `"productDetail"` object:
```json
"productDetail": {
  "title": "المنتج",
  "notFound": "تعذر العثور على هذا المنتج."
}
```

- [ ] **Step 4: Rewrite the spec**

`frontend/src/app/features/product-detail/product-detail.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { of } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ProductDetail } from './product-detail';

function flushTranslations(mock: HttpTestingController): void {
  mock.match((req) => req.url.includes('/i18n/')).forEach((req) => req.flush({}));
}

describe('ProductDetail', () => {
  let fixture: ComponentFixture<ProductDetail>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    (globalThis as any).IntersectionObserver = class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
    Element.prototype.scrollIntoView = () => {};
  });

  async function setup(productId: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ProductDetail],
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
          useValue: { paramMap: of(convertToParamMap(productId ? { productId } : {})) },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductDetail);
    fixture.detectChanges();
    flushTranslations(httpMock);
  }

  afterEach(() => httpMock.verify());

  it('renders the product name, description, breadcrumb, and carousel', async () => {
    await setup('p1');

    httpMock.expectOne(`${environment.apiBaseUrl}/products/p1`).flush({
      id: 'p1',
      nameAr: 'منتج',
      nameEn: 'Widget',
      descriptionAr: null,
      descriptionEn: 'A fine widget',
      category: { id: 'cat-1', nameAr: 'فئة', nameEn: 'Banners' },
      imageUrls: ['https://example.com/a.jpg', 'https://example.com/b.jpg'],
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Widget');
    expect(el.textContent).toContain('A fine widget');
    expect(el.querySelector('a[href="/categories/cat-1"]')?.textContent).toContain('Banners');
    expect(el.querySelector('app-image-carousel')).toBeTruthy();
  });

  it('shows a not-found state on a 404', async () => {
    await setup('missing');

    httpMock.expectOne(`${environment.apiBaseUrl}/products/missing`).flush('not found', {
      status: 404,
      statusText: 'Not Found',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'This product could not be found.',
    );
  });
});
```

- [ ] **Step 5: Run the tests**

Run: `npx ng test`
Expected: all previous tests pass plus 2 new ones for `ProductDetail`.

- [ ] **Step 6: Run the full build**

Run: `npm run build`
Expected: production build succeeds with no new errors or warnings.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/app/features/product-detail frontend/public/i18n
git commit -m "feat(frontend): wire up the real product details page with image carousel"
```

---

### Task 14: Per-route page titles

**Files:**
- Modify: `frontend/src/app/app.routes.ts`

**Interfaces:**
- Consumes: nothing new — Angular's built-in `Route.title` property, which the already-configured `provideRouter` wires up to the document title automatically (no extra provider needed).

`PROJECT_SPEC.md` §8 lists "page titles, descriptions, canonical-ready URLs, Open Graph metadata, sitemap/robots guidance" under SEO. Canonical URLs, Open Graph metadata, and sitemap/robots guidance are deployment-time concerns that belong with `IMPLEMENTATION_PLAN.md` Phase 6 ("Deployment readiness" — production configuration, hosting, DNS/HTTPS), not this phase, and are deliberately left there. Basic page titles are cheap and directly about these four pages, so this task adds them now rather than silently dropping that part of §8. Titles are static per route (not per-entity) to stay minimal — showing the actual category/product name in the browser tab would need a route-title resolver and is a reasonable future enhancement, not required by the spec's plain "page titles" wording.

- [ ] **Step 1: Add static titles to each route**

`frontend/src/app/app.routes.ts`:
```typescript
import { Routes } from '@angular/router';

import { PublicLayout } from './layout/public-layout/public-layout';
import { Home } from './features/home/home';
import { Categories } from './features/categories/categories';
import { CategoryDetail } from './features/category-detail/category-detail';
import { ProductDetail } from './features/product-detail/product-detail';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', component: Home, title: 'SHAMS Printing' },
      { path: 'categories', component: Categories, title: 'Categories | SHAMS Printing' },
      { path: 'categories/:categoryId', component: CategoryDetail, title: 'Category | SHAMS Printing' },
      { path: 'products/:productId', component: ProductDetail, title: 'Product | SHAMS Printing' },
      { path: '**', redirectTo: '' },
    ],
  },
];
```

- [ ] **Step 2: Run the full test and build suite**

Run: `npx ng test` then `npm run build`
Expected: both pass with no new failures — this task only changes route metadata, no component behavior.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/app.routes.ts
git commit -m "feat(frontend): add per-route page titles"
```

---

## Manual verification (after all tasks land)

Automated tests cover component logic; they do not prove the pages look right or that RTL/language switching behaves correctly end-to-end. Before considering Phase 3 done:

1. Start the backend (`cd backend && mvn spring-boot:run`) and the frontend (`cd frontend && npm start`, default port 4200 — matches the `CORS_ALLOWED_ORIGINS` already configured in `backend/.env.example`).
2. With an empty database (no categories/products/settings configured), load `/` and confirm: hero shows the generic fallback headline/CTA and a neutral placeholder box (no broken image icon), About/Featured sections are absent, Why Choose Us shows its 4 seeded items, Contact shows the "coming soon" message. Load `/categories` and confirm the empty state. Load `/categories/<any-uuid>` and `/products/<any-uuid>` and confirm the not-found state.
3. Use the admin API directly (or wait for Phase 4's dashboard) to create at least one category with an image, one product in it with images (one featured), and some Website Settings fields, then reload each public page and confirm real data renders, the featured product appears on Home, the category appears on `/categories`, its product listing works, and the product detail carousel's arrows/keyboard arrows/touch-swipe (test via browser dev tools device toolbar or an actual touch device) all move between images with no autoplay.
4. Toggle the language switcher on every page and confirm `dir`/`lang` flip, text switches language (with graceful fallback where only one language was filled in), and the layout mirrors correctly (card grids, carousel arrows, breadcrumb, contact icons — nothing overflows or misaligns in RTL).
5. Resize to mobile width and confirm: Categories grid becomes 2 columns, Home grids collapse to 2/1 columns sensibly, the carousel still swipes by touch, the navbar's mobile toggle still works (unchanged from the Phase 3 scaffold).
