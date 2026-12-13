# Admin Change Password Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the admin change their password from a dashboard screen.

**Architecture:** Authenticated `POST /api/auth/change-password` backed by `AdminPasswordService` (BCrypt check of the current password, then re-hash). Angular form at `/admin/change-password` calls it through `AuthService`, then logs out and shows a notice on the login page.

**Tech Stack:** Spring Boot 3.3 / Spring Security / JUnit 5 + Mockito + MockMvc; Angular 21 reactive forms, ngx-translate, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-13-admin-change-password-design.md`

## Global Constraints
- New password: min 12 characters, max 128; must differ from the current one; the confirmation must match (frontend only).
- Wrong current password → HTTP 400, `code: "VALIDATION_FAILED"`, `fieldErrors: [{ field: "currentPassword", ... }]`. Same-as-current → the same shape on `newPassword`.
- Success → 204, no body.
- Endpoint authenticated (covered by `anyRequest().authenticated()`; no permitAll).
- All UI copy in both `public/i18n/en.json` and `ar.json`.
- Backend tests that need Docker (Testcontainers) can't run on this machine; use WebMvc and Mockito tests and verify live.

## Review Focus
1. A wrong current password must show an inline error on the current-password field, not a generic error → frontend test in Task 2.
2. A whitespace-only or 12-space new password must be rejected (`@NotBlank` + `@Size`) → backend controller test in Task 1.
3. Confirm ≠ new must block submit with no request sent → frontend test in Task 2.
4. After success, the old token must be gone from memory (`AuthService.logout()` called) and the user on `/admin/login?passwordChanged=1` → frontend test in Task 2.
5. The new password must actually work for login (hash saved) → service test asserts the saved hash matches via the real `BCryptPasswordEncoder`, Task 1.

---

### Task 1: Backend endpoint

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/auth/dto/ChangePasswordRequest.java` (`@NotBlank currentPassword`; `@NotBlank @Size(min = 12, max = 128) newPassword`; Lombok `@Getter @Setter`, like `LoginRequest`)
- Create: `backend/src/main/java/com/shamsprinting/common/FieldValidationException.java` — `FieldValidationException(String field, String message)`, getters `getField()`
- Modify: `GlobalExceptionHandler` — handle `FieldValidationException` → 400 `ApiError.of(400, "VALIDATION_FAILED", "Validation failed", List.of(new ApiFieldError(field, message)))`
- Create: `backend/src/main/java/com/shamsprinting/admin/AdminPasswordService.java` — `void changePassword(String username, String currentPassword, String newPassword)`; `@Transactional`
- Modify: `AuthController` — `@PostMapping("/change-password") @ResponseStatus(NO_CONTENT) changePassword(@Valid @RequestBody ChangePasswordRequest, Authentication)` → `adminPasswordService.changePassword(authentication.getName(), …)`
- Test: `backend/src/test/java/com/shamsprinting/admin/AdminPasswordServiceTest.java`, `AuthControllerTest`, `SecurityConfigTest`

- [ ] **Step 1: Failing tests.**
  `AdminPasswordServiceTest` (Mockito `AdminRepository`, real `BCryptPasswordEncoder`; admin `owner` with hash of `old-password-123`):
  - `changePassword_withCorrectCurrent_savesNewHash`: after the call, `passwordEncoder.matches("new-password-456", admin.getPasswordHash())` is true and `adminRepository.save(admin)` was called.
  - `changePassword_withWrongCurrent_throwsFieldErrorOnCurrentPassword`: throws `FieldValidationException` with `getField()` = `"currentPassword"`; nothing saved.
  - `changePassword_withSameAsCurrent_throwsFieldErrorOnNewPassword`: new = `old-password-123` → field `"newPassword"`.
  - `changePassword_unknownUser_throws`: `findByUsername` empty → `ResourceNotFoundException`.
  `AuthControllerTest` (add `@MockBean AdminPasswordService`; the request carries `.principal(new UsernamePasswordAuthenticationToken("owner", null))`):
  - `changePassword_valid_returns204AndDelegates`: verify `changePassword("owner", "old-password-123", "new-password-456")`.
  - `changePassword_shortNewPassword_returns400WithFieldError`: new `short` → 400, `$.fieldErrors[0].field` = `newPassword`.
  - `changePassword_blankNewPassword_returns400`: new = 12 spaces → 400.
  - `changePassword_wrongCurrent_returns400OnCurrentPassword`: the service throws `FieldValidationException("currentPassword", …)` → 400, `$.code` = `VALIDATION_FAILED`, `$.fieldErrors[0].field` = `currentPassword`.
  `SecurityConfigTest` (Docker only): `changePassword_withoutToken_returns401`.
- [ ] **Step 2: Run** `mvn -q -f backend/pom.xml test -Dtest=AdminPasswordServiceTest,AuthControllerTest` → compilation fails or the tests fail.
- [ ] **Step 3: Implement** the files above.
- [ ] **Step 4: Run** the same command plus the full non-Docker list from the deployment plan → all pass.
- [ ] **Step 5: Commit** `feat(backend): add authenticated change-password endpoint`.

### Task 2: Dashboard screen

**Files:**
- Modify: `frontend/src/app/core/services/auth.service.ts` — `changePassword(currentPassword: string, newPassword: string): Observable<void>` → `POST ${apiBaseUrl}/auth/change-password`
- Create: `frontend/src/app/features/admin/account/change-password-form.{ts,html,scss,spec.ts}` — class `ChangePasswordForm`, selector `app-change-password-form`; fields `currentPassword`, `newPassword`, `confirmPassword`; reuse the admin login's field/error markup classes as a pattern (own SCSS, same tokens)
- Modify: `frontend/src/app/app.routes.ts` — admin child `{ path: 'change-password', component: ChangePasswordForm, title: 'Change Password | SHAMS Printing' }`
- Modify: `admin-sidebar.html` — link `/admin/change-password` (`admin.sidebar.changePassword`) as the last nav item
- Modify: `admin-login.ts/.html` — when the query param `passwordChanged` is present, show `admin.login.passwordChanged` (role="status")
- Modify: `public/i18n/en.json`, `ar.json` — `admin.sidebar.changePassword`; `admin.login.passwordChanged`; `admin.changePassword.{title,current,new,confirm,hint,required,tooShort,mismatch,wrongCurrent,sameAsCurrent,submit,submitting}`
- Test: `change-password-form.spec.ts`, `auth.service.spec.ts`, `admin-login.spec.ts`, the route test

- [ ] **Step 1: Failing tests.**
  `auth.service.spec`: `changePassword posts both passwords` → `expectOne` POST `${apiBaseUrl}/auth/change-password` with body `{ currentPassword: 'a', newPassword: 'b' }`.
  `change-password-form.spec`:
  - `blocks submit when confirmation does not match`: values `old-password-123`, `new-password-456`, `different-456` → no HTTP request; `mismatch` error shown.
  - `blocks submit when the new password is shorter than 12`: no request.
  - `on success logs out and navigates to /admin/login with passwordChanged`: spy `AuthService.logout`, `Router.navigate` called with `['/admin/login']`, `{ queryParams: { passwordChanged: 1 } }`.
  - `shows the wrong-current error on 400 with field currentPassword`: flush a 400 `{ code: 'VALIDATION_FAILED', fieldErrors: [{ field: 'currentPassword', message: 'x' }] }` → the text for `admin.changePassword.wrongCurrent` is rendered; not logged out.
  - `shows sameAsCurrent on 400 with field newPassword`.
  `admin-login.spec`: `shows the password-changed notice when the query param is set`.
  The route test: `/admin/change-password` maps to `ChangePasswordForm` under the guarded admin route.
- [ ] **Step 2: Run** `npx ng test --watch=false` in `frontend/` → the new tests fail.
- [ ] **Step 3: Implement** the files above (a form-level validator for the confirmation match).
- [ ] **Step 4: Run** the tests, `npm run lint` and `npm run build` → all pass.
- [ ] **Step 5: Commit** `feat(frontend): add change-password screen to the admin dashboard`.

### Task 3: Ship and verify live
- [ ] Push to `main`; wait for Render (backend) and Netlify (frontend) to go live.
- [ ] Live checks: `POST /api/auth/change-password` without a token → 401; with a fake token → 401.
- [ ] Owner checks in the browser: the sidebar link is visible; a wrong current password shows the inline error; a real change logs out and shows the notice; login with the new password works.
