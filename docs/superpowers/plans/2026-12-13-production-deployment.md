# SHAMS Production Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the SHAMS public site, admin dashboard, Spring Boot backend and PostgreSQL online at free provider subdomains, with the backend on Render Starter ($7/mo, owner-approved).

**Architecture:** Backend in Docker on a Render web service (Starter plan), database on a Neon free project (direct connection, SSL), frontend as a static Netlify site that calls the Render URL directly over CORS. All secrets are entered by the owner in Render's dashboard; the repo holds only names.

**Tech Stack:** Spring Boot 3.3.5 / Java 21 / Maven, Flyway, Spring Security JWT, Angular 21, Render, Neon, Netlify, ImageKit.

**Spec:** `docs/superpowers/specs/2026-12-13-production-deployment-design.md`

## Global Constraints
- No secret value ever appears in a committed file, a commit message, or frontend code. `render.yaml` secrets use `sync: false`.
- Never point any command at the owner's local database except read-only startup checks; never run `flyway clean`, never edit `backend/.env`.
- No charges beyond Render Starter. If any provider asks for a card or payment (other than Render Starter), stop and ask the owner.
- Steps marked **[OWNER]** are done by the owner in a browser; Claude gives exact click-by-click instructions and waits for confirmation.
- Production backend URL and Netlify URL are not secret; they may be committed.
- Backend local port stays 8081; Render injects `PORT`.

## Review Focus
1. Deep-link refresh on Netlify (e.g. reload `/admin/products`) must serve the app, not a 404 → `netlify.toml` SPA fallback, verified in Task 5.
2. Render routes traffic to `$PORT`; a hard-coded 8081 means a failed deploy → `server.port: ${PORT:8081}`, verified by Task 4's health check.
3. A multi-image upload (several files, under 30 MB) from the Netlify origin must pass the CORS preflight with `Authorization` + multipart → checked in Task 6.
4. `/actuator/health` must be public but expose nothing else (no `/actuator/env`, no component details) → test in Task 1.
5. The JWT must not be sent to non-API origins once the API is cross-origin → `authTokenInterceptor` only attaches to `environment.apiBaseUrl`, test in Task 3.

---

### Task 1: Backend production settings + health endpoint

**Files:**
- Modify: `backend/pom.xml` (add `spring-boot-starter-actuator`)
- Modify: `backend/src/main/resources/application.yml`
- Modify: `backend/src/main/java/com/shamsprinting/security/SecurityConfig.java:49-51`
- Test: `backend/src/test/java/com/shamsprinting/security/SecurityConfigTest.java`

**Interfaces:**
- Produces: `GET /actuator/health` → 200 `{"status":"UP"}` without auth (includes the DB check); every other `/actuator/**` path → not 200.

- [ ] **Step 1: Write failing tests** in `SecurityConfigTest`:
  - `health_withoutToken_returnsUp`: `GET /actuator/health` → status 200, body contains `"status":"UP"`, body does **not** contain `"components"`.
  - `actuatorEnv_isNotExposed`: `GET /actuator/env` → status is not 200.
- [ ] **Step 2: Run** `mvn -f backend/pom.xml test -Dtest=SecurityConfigTest` → the new tests fail (404/401 on health).
- [ ] **Step 3: Implement.**
  - pom: add `org.springframework.boot:spring-boot-starter-actuator` (version from parent).
  - `application.yml`: `server.port: ${PORT:8081}`; `server.forward-headers-strategy: framework`; `spring.datasource.hikari.maximum-pool-size: ${DB_POOL_SIZE:5}`; `management.endpoints.web.exposure.include: health`; `management.endpoint.health.show-details: never`.
  - `SecurityConfig`: add `.requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()` before `anyRequest()`.
- [ ] **Step 4: Run** the full backend suite `mvn -f backend/pom.xml test` → all pass (needs Docker for Testcontainers; if Docker isn't available on this machine, report that the integration tests could not run and run `mvn -f backend/pom.xml test -Dtest='*ServiceTest,JwtServiceTest,ImageValidationTest'` instead, and note it).
- [ ] **Step 5: Commit** `feat(backend): add public health endpoint and production server settings`.

### Task 2: Docker image + Render blueprint

**Files:**
- Create: `backend/Dockerfile`, `backend/.dockerignore`, `render.yaml` (repo root)

**Interfaces:**
- Consumes: Task 1's `PORT` binding and `/actuator/health`.
- Produces: a Render blueprint with service name `shams-backend` (URL `https://shams-backend.onrender.com` if the name is free; otherwise Render appends a suffix — record the real URL).

- [ ] **Step 1: Write the `Dockerfile`.** Build stage `maven:3.9-eclipse-temurin-21` running `mvn -q -DskipTests package` (tests already ran in CI/local); runtime stage `eclipse-temurin:21-jre`, a non-root user, copies the single jar as `app.jar`, `ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC -Xss512k"`, `EXPOSE 8081`, `ENTRYPOINT ["java","-jar","/app/app.jar"]`.
- [ ] **Step 2: Write `.dockerignore`:** `target/`, `.env`, `.env.*`, `!.env.example`, `*.iml`, `.idea/`.
- [ ] **Step 3: Write `render.yaml`:** one `web` service, `name: shams-backend`, `runtime: docker`, `plan: starter`, `region: frankfurt`, `rootDir: backend`, `dockerfilePath: ./Dockerfile`, `healthCheckPath: /actuator/health`, `autoDeploy: true`, branch `main`; `envVars` with `sync: false` for `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_BOOTSTRAP_USERNAME`, `ADMIN_BOOTSTRAP_PASSWORD`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_URL_ENDPOINT`, `CORS_ALLOWED_ORIGINS`; plain value `JWT_ACCESS_TOKEN_TTL_MINUTES: "30"`.
- [ ] **Step 4: Verify the jar boots like production** (Docker isn't installed locally, so Render does the image build): `mvn -f backend/pom.xml -q -DskipTests package`, then run `java -XX:MaxRAMPercentage=75 -jar backend/target/*.jar` with the local `backend/.env` values and `PORT=8099` → `curl http://localhost:8099/actuator/health` returns `{"status":"UP"}`. The local DB is only read (migrations already applied; nothing new runs). Stop the process.
- [ ] **Step 5: Secret scan:** `git diff --cached` contains no value from `backend/.env` (check with `grep -F -f` against the `.env` values, never echoing them).
- [ ] **Step 6: Commit** `build: add backend Dockerfile and Render blueprint`; **push** to `origin main` (the owner approved deploying from `main`).

### Task 3: Frontend hosting config + token scoping

**Files:**
- Create: `frontend/netlify.toml`
- Modify: `frontend/src/app/core/interceptors/auth-token.interceptor.ts`
- Test: `frontend/src/app/core/interceptors/auth-token.interceptor.spec.ts`

**Interfaces:**
- Consumes: `environment.apiBaseUrl`.
- Produces: a Netlify build from base `frontend`.

- [ ] **Step 1: Write failing test** `does not attach the token to non-API URLs`: with a token set, a request to `https://ik.imagekit.io/x.jpg` has no `Authorization` header; the existing test for an `${environment.apiBaseUrl}/...` request still expects `Bearer <token>`.
- [ ] **Step 2: Run** `npm --prefix frontend test -- --watch=false` → the new test fails.
- [ ] **Step 3: Implement:** attach the header only when `req.url.startsWith(environment.apiBaseUrl)`.
- [ ] **Step 4: Write `netlify.toml`:** `[build] base = "frontend"`, `command = "npm run build"`, `publish = "dist/frontend/browser"`; `[build.environment] NODE_VERSION = "22"`; `[[redirects]] from = "/*" to = "/index.html" status = 200`.
- [ ] **Step 5: Run** `npm --prefix frontend test -- --watch=false`, `npm --prefix frontend run lint`, `npm --prefix frontend run build` → all pass.
- [ ] **Step 6: Commit** `build(frontend): add Netlify config and scope the auth token to API requests`; push.

### Task 4: Database and backend go live [OWNER + Claude]

- [ ] **Step 1 [OWNER]: Neon.** Sign up at neon.tech (GitHub login, no card) → New project `shams`, Postgres 17, region **AWS Europe (Frankfurt)** → Connect → turn **Connection pooling OFF** → copy the host, database, user and password. Stop if Neon asks for a card.
- [ ] **Step 2 [OWNER]: generate secrets locally** (never pasted into chat): JWT secret with `openssl rand -base64 48`; a new admin password (16+ characters, not the local one).
- [ ] **Step 3 [OWNER]: Render.** Sign up at render.com with GitHub → authorize the `shamsPage` repo → New → Blueprint → select the repo → Render reads `render.yaml` → confirm the **Starter** plan and add the card (approved) → fill the secrets: `DB_URL=jdbc:postgresql://<neon-host>/<db>?sslmode=require`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_BOOTSTRAP_USERNAME`, `ADMIN_BOOTSTRAP_PASSWORD`, the three ImageKit values (copied from local `backend/.env`), and `CORS_ALLOWED_ORIGINS` set temporarily to `http://localhost:4200` → Apply. The owner sends Claude the service URL.
- [ ] **Step 4: Verify** (Claude): `curl https://<render-url>/actuator/health` → `{"status":"UP"}`; `curl https://<render-url>/api/categories` → 200 `[]`; `curl https://<render-url>/api/site-settings` → 200. If the deploy fails, the owner pastes the Render log (secrets redacted) and Claude fixes it.

### Task 5: Frontend goes live [OWNER + Claude]

**Files:**
- Modify: `frontend/src/environments/environment.ts` (`apiBaseUrl: '<render-url>/api'`)

- [ ] **Step 1:** Set `apiBaseUrl`; run `npm --prefix frontend run build` → passes; commit `chore(frontend): point the production build at the Render backend`; push.
- [ ] **Step 2 [OWNER]: Netlify.** Sign up at netlify.com with GitHub (free; stop if asked for a card) → Add new project → Import from GitHub → `shamsPage` → Netlify picks up `netlify.toml` → Deploy → Site configuration → change the site name to e.g. `shams-printing` → send Claude the `https://<name>.netlify.app` URL.
- [ ] **Step 3 [OWNER]:** in Render → shams-backend → Environment → set `CORS_ALLOWED_ORIGINS=https://<name>.netlify.app` → Save (Render redeploys).
- [ ] **Step 4: Verify** `curl -I https://<name>.netlify.app/admin/products` → 200 (SPA fallback).

### Task 6: Production verification, cleanup, README

**Files:**
- Modify: `README.md` (Status + new "Production" section: URLs, where each secret lives, redeploy = push to `main`, how to rotate a secret, the Render Starter cost)

- [ ] **Step 1: API checks** (curl):
  - Login with the bootstrap credentials (the owner types them, or Claude runs it with values the owner provides in the terminal via `!`) → 200 with `accessToken`.
  - `GET /api/admin/categories` with the token → 200; without it → 401.
  - Preflight `OPTIONS /api/admin/products` with `Origin: https://<name>.netlify.app`, `Access-Control-Request-Method: POST`, `Access-Control-Request-Headers: authorization,content-type` → 200 with that origin allowed; the same with `Origin: https://evil.example` → no `Access-Control-Allow-Origin`.
- [ ] **Step 2: Dashboard flow** (the owner in the browser, or Claude via the browser tool if available): log in at `/admin` → create the category `TEST — delete me` with an image → create a product in it with 3 images → set the 2nd as main → edit the title → check that the public site shows them in Arabic and English → delete the product and the category → confirm the images are gone from the ImageKit media library.
- [ ] **Step 3: Public site:** home, categories, a deep-link refresh, and the language toggle all load with no console errors.
- [ ] **Step 4 [OWNER]:** after the first successful login, replace `ADMIN_BOOTSTRAP_PASSWORD` in Render with a random throwaway value. Don't delete it: `AdminBootstrapRunner` takes it via `@Value` with no default, so a missing value stops startup. It's ignored once an admin exists (`adminRepository.count() > 0`), so the real password then lives only as a BCrypt hash in Neon.
- [ ] **Step 5:** update the README; commit `docs: document the production deployment`; push.
- [ ] **Step 6:** report to the owner: live URLs, what was tested and the results, the monthly cost, and anything left over (logo, catalogue content).
