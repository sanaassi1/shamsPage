# SHAMS Printing — Website & Admin Dashboard

Bilingual (Arabic/English) public website and private admin dashboard for SHAMS Printing — a digital catalogue and company profile site. Not an e-commerce store (no cart, checkout, or payments — see `SHAMS_Printing_Project_Spec/PROJECT_SPEC.md` for full exclusions).

## Stack
- **Frontend:** Angular (standalone components), ngx-translate for runtime AR/EN switching.
- **Backend:** Spring Boot, Java 21, Maven.
- **Database:** PostgreSQL, Flyway migrations.
- **Image storage:** ImageKit (backend-mediated uploads only — no ImageKit private key ever reaches the frontend).
- **Auth:** Stateless JWT access tokens (short-lived, ~30 min), single admin account, no public registration.

## Project structure
```
backend/    Spring Boot API (controller/service/repository/entity/DTO/mapper layers)
frontend/   Angular app (public site + admin dashboard)
SHAMS_Printing_Project_Spec/   Source specification documents (do not edit; implementation follows these)
```

## Prerequisites
- Java 21 (`java -version`)
- Maven 3.9+ (`mvn -version`)
- Node.js 20+ and npm (`node -v`, `npm -v`)
- Angular CLI (`npm install -g @angular/cli`)
- PostgreSQL 14+ running locally
- An ImageKit account (for image uploads — free tier is sufficient for development)

## Local setup

### 1. Database
A dedicated role/database should already exist (`shams_app` / `shams_printing`). If not, as the postgres superuser:
```sql
CREATE ROLE shams_app WITH LOGIN PASSWORD '<choose-a-password>';
CREATE DATABASE shams_printing OWNER shams_app;
```

### 2. Backend environment
```
cd backend
cp .env.example .env
```
Edit `backend/.env` and set real values for `DB_PASSWORD`, `ADMIN_BOOTSTRAP_USERNAME`/`ADMIN_BOOTSTRAP_PASSWORD` (used only on first run to create the single admin account), `JWT_SECRET`, and ImageKit credentials (`IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_URL_ENDPOINT`). `backend/.env` is gitignored — never commit it.

### 3. Run the backend
```
cd backend
mvn spring-boot:run
```
Flyway migrations run automatically on startup. On first run with no existing admin row, the bootstrap process creates exactly one admin account from `ADMIN_BOOTSTRAP_USERNAME`/`ADMIN_BOOTSTRAP_PASSWORD` (password is BCrypt-hashed before storage; the plaintext env value should be rotated/removed after first boot in a real deployment).

### 4. Run the frontend
```
cd frontend
npm install
npm start
```
The Angular dev server proxies/talks to the backend at the URL configured in `frontend/src/environments/environment.ts` (no secrets live in the frontend).

## Running tests

**Frontend:** `cd frontend && npm test` — no setup required.

**Backend:** `cd backend && mvn test` — requires Docker to be running locally. The full-context
integration tests (`ShamsPrintingApplicationSmokeTest`, `ProductCatalogueIntegrationTest`,
`SecurityConfigTest`) use [Testcontainers](https://testcontainers.com/) to start a real, throwaway
`postgres:16-alpine` container automatically — this is separate from, and does not touch, the
database configured via `DB_URL` in `backend/.env` for actually running the app with
`mvn spring-boot:run`.

## Auth design note
Access tokens are short-lived JWTs returned in the login response body and kept in memory on the frontend (never `localStorage`), attached via an HTTP interceptor. There is no refresh token — this avoids the extra attack surface of persisted refresh tokens for what is a single-admin internal tool; the trade-off is that the admin must log in again after the token expires. Logout is primarily client-side token discard plus natural short expiry.

## Image storage (ImageKit)
Images (category photos, product photos, hero/about images) are uploaded by the browser to this backend, which re-uploads them to ImageKit using a private server-side API key and stores only the returned `url` and `fileId` in PostgreSQL — the file bytes are never stored in the database. ImageKit credentials live only in `backend/.env` (`IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_URL_ENDPOINT`) and are never exposed to the frontend or returned in any API response. Only `IMAGEKIT_PRIVATE_KEY` is strictly required for the backend to function; the other two are stored for future frontend use (e.g. building transformation URLs) but aren't used by any backend code yet.

Accepted file types: JPEG, PNG, WebP. Max size: 5 MB per file. Oversized or wrong-type uploads return `413`/`415` before any network call to ImageKit.

**Cleanup trade-off:** uploads happen before the database write; deletes of a now-superseded or removed image happen after it. If an upload succeeds but the following database write fails, the new asset is orphaned in ImageKit (harmless, unreferenced — not retried automatically). If a delete call to ImageKit fails after the database write already succeeded, the failure is logged server-side and the request still succeeds — the asset becomes an orphan in ImageKit (unreferenced in the database and not retried automatically, same as the upload-success-then-db-fail case). Both are candidates for a periodic cleanup job if they prove to accumulate in practice.

## Known limitations / pending user input
- **Logo:** no official SHAMS logo asset was supplied. A placeholder location will be created when the Angular app is scaffolded (Phase 3); the real logo must be provided before any production-facing build.
- **Production catalogue data:** intentionally empty. Categories/products are added later through the admin dashboard — nothing is hardcoded or invented.
- **Deployment/domain:** not purchased or deployed; this repo only prepares deployment-ready configuration (see Phase 6 of `SHAMS_Printing_Project_Spec/IMPLEMENTATION_PLAN.md`).

## Status
Phase 0 (workspace setup) and Phase 1 (backend foundation — admin auth, Category/Product/Website Settings domains, exception handling, CORS, dashboard summary) are complete and verified against a real local PostgreSQL database. See `docs/superpowers/plans/2026-12-07-phase1-backend-foundation.md` for the detailed task-by-task record. Phase 2 (ImageKit image integration — category/product/site-settings image upload and management) is complete and verified end-to-end against a real ImageKit account and real PostgreSQL data; see `.superpowers/sdd/2026-12-07-imagekit-integration/` for the detailed task-by-task record.
