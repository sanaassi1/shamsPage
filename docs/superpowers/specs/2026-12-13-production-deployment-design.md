# SHAMS Printing — Production Deployment Design

Date: 2026-12-13

## Intent
Put the real SHAMS website online now — public site, admin dashboard, Spring Boot backend, PostgreSQL — on hosting-provided free subdomains. No domain purchase. The owner wants a working site, not deployment-ready files.

## Goals
- Public site and admin dashboard reachable over HTTPS at provider subdomains.
- Backend always on (no cold-start wait for visitors or the admin).
- Production schema created by the existing Flyway migrations (V1–V5).
- Admin login, category/product CRUD and ImageKit uploads all verified working in production.

## Non-goals
- Buying or configuring a custom domain.
- New features, redesigns, SEO work, or seeding catalogue data (the catalogue is intentionally empty — the owner adds it via the dashboard).
- CI/CD beyond the providers' built-in "deploy on push to `main`".

## Anti-goals (a failure even if the site works)
- Any secret (DB password, JWT secret, ImageKit private key, admin password) committed to git or shipped in frontend code.
- Touching, overwriting or migrating the owner's local database.
- Any charge beyond the approved Render Starter plan, or any card entered without the owner's yes.

## Constraints
- Single GitHub repo `sanaassi1/shamsPage` (frontend + backend), branch `main`.
- Backend: Spring Boot 3.3.5, Java 21, no Maven wrapper. Frontend: Angular 21, build output `frontend/dist/frontend/browser`.
- Auth: JWT returned in the login response body, held in memory, sent as `Authorization` header; no cookies. So a cross-origin frontend → backend setup needs only CORS, no cookie/SameSite handling.
- Uploads: 5 MB per file, 30 MB per request (already configured).
- Account creation, GitHub connections and entering secrets into dashboards are done by the owner, guided step by step. Claude never sees the production secrets unless the owner chooses to share them.

## Approaches considered
| | Backend | Database | Frontend | Verdict |
|---|---|---|---|---|
| A | Render | Neon free | Netlify free | **Chosen**, with backend on Render Starter ($7/mo) — owner approved option 1 |
| B | Render | Render free Postgres | Render static | Rejected: Render free Postgres is deleted after 30 days |
| C | Koyeb | Neon | Netlify | Rejected: Koyeb requires a card; reports of paid-by-default accounts |
| — | Render Starter + Render Postgres ($13/mo) | | | Offered; owner chose the $7 option |

## Decisions
**Hosting**
- Backend: Render web service, **Starter plan ($7/mo, owner-approved)**, built from a Dockerfile, auto-deploy on push to `main`. URL: `https://<name>.onrender.com`.
- Database: Neon free project (no card), region close to the Render region. Use Neon's **direct (non-pooled)** connection string with `sslmode=require` — Flyway and Hikari don't play well with PgBouncer transaction pooling.
- Frontend: Netlify free site, built from the repo's `frontend/` folder, auto-deploy on push to `main`. URL: `https://<name>.netlify.app`.

**Frontend → backend wiring (Claude's call):** the production build calls the Render URL directly (`apiBaseUrl: 'https://<name>.onrender.com/api'`), with `CORS_ALLOWED_ORIGINS` set to the Netlify URL. Not via a Netlify `/api` proxy: Netlify proxies have request time and size limits that could break 30 MB multi-image uploads. The Render URL is public, not a secret, so it lives in `environment.ts`.

**Repo changes (all non-secret)**
- `backend/Dockerfile`: multi-stage — Maven + Temurin 21 build stage, Temurin 21 JRE runtime, non-root user, JVM tuned for 512 MB (`-XX:MaxRAMPercentage=75`).
- `backend/.dockerignore`.
- `application.yml`: `server.port: ${PORT:8081}` (Render injects `PORT`); `server.forward-headers-strategy: framework` (behind Render's proxy); small Hikari pool (e.g. max 5) to stay inside Neon free connection limits.
- Add `spring-boot-starter-actuator`, exposing **only** `/actuator/health` with details hidden, and permit it in `SecurityConfig`. This is the health endpoint Render checks and the one used in testing; it also proves DB connectivity (the DB health indicator is included in the overall status).
- `render.yaml` blueprint: one web service, `plan: starter`, Docker, root `backend/`, health check `/actuator/health`; every secret declared `sync: false` so values are typed into Render's dashboard, never into the file.
- `frontend/netlify.toml`: build command, publish dir `dist/frontend/browser`, SPA fallback (`/* → /index.html 200`) so deep links like `/admin/products` work.
- `frontend/src/environments/environment.ts`: production `apiBaseUrl` → the Render URL.
- README: update the Status section and add a short "Production" section (URLs, where each secret lives, how to redeploy, how to roll a secret).

**Secrets (entered by the owner in Render's dashboard only)**
`DB_URL`, `DB_USERNAME`, `DB_PASSWORD` (from Neon), `JWT_SECRET` (new, generated locally with `openssl rand -base64 48` — not reused from local), `ADMIN_BOOTSTRAP_USERNAME`, `ADMIN_BOOTSTRAP_PASSWORD` (new strong password, not the local one), `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_URL_ENDPOINT`, `CORS_ALLOWED_ORIGINS`. The ImageKit private key stays backend-only (it already is). The frontend has no secrets.

**Order** (each step leaves something checkable)
1. Repo changes above, verified locally (backend tests, Docker image builds and boots against the local DB read-only — or skipped if Docker isn't installed; frontend lint/test/build). Commit and push.
2. Owner creates a Neon project → gives Claude only the non-secret host/db name if useful; enters the credentials in Render later.
3. Owner creates a Render account, connects GitHub, creates the service from `render.yaml`, chooses Starter, enters the card (approved) and the secrets.
4. First deploy: Flyway creates the schema in Neon; the admin bootstrap creates the one admin.
5. Owner creates a Netlify site from the repo; Claude sets the Render URL in `environment.ts` and pushes; the owner sets `CORS_ALLOWED_ORIGINS` in Render to the Netlify URL.
6. Production tests (below); fix anything found; update the README.

**Production tests**
- `GET /actuator/health` → `UP` (backend and DB connectivity).
- `GET /api/categories`, `/api/products`, `/api/site-settings` → 200 with empty or real data.
- Admin login with the bootstrap credentials → token; an admin endpoint with the token → 200; without it → 401.
- CORS: a preflight from the Netlify origin is allowed; a random origin is not.
- Through the dashboard (owner at the browser, or Claude via the browser tool if available): create a test category with an image, a product with several images, set the main image, edit, then delete both — confirming the ImageKit assets are created and then removed.
- Public site: home, categories, product page and a deep-link refresh all load from the Netlify URL, in Arabic and English.
- Recommend the owner removes `ADMIN_BOOTSTRAP_PASSWORD` from Render after the first successful login (the bootstrap only runs when no admin exists).

**ImageKit (Claude's call):** production reuses the owner's existing ImageKit account and keys. A second account isn't needed for a site this size; test uploads made during verification are deleted afterwards.

## Left to the builder
- Exact Render and Neon regions (pick the same or nearby regions; Frankfurt is fine for both).
- Exact Hikari and JVM numbers, within the 512 MB limit.
- Whether `render.yaml` or manual dashboard setup is smoother at the time — the result must be the same.
- How to verify the Docker image locally if Docker isn't installed (fall back to `mvn package` + `java -jar` with prod-like settings).

## Risks
- The Neon free plan suspends compute after 5 idle minutes; the first query after that takes under a second. Acceptable.
- The Neon free plan has 1 GB storage — ample, since images live in ImageKit.
- Render Starter has 512 MB RAM. If Spring Boot gets OOM-killed, the next step up is Standard ($25/mo) — **only with the owner's approval**; first, tune the JVM.
- Provider free-tier terms change; verify at signup and stop if any card or charge appears unexpectedly (other than Render Starter).
