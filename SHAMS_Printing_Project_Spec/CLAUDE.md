# SHAMS Printing Website — Claude Code Instructions

You are the lead full-stack engineer implementing the SHAMS Printing public website and its private admin dashboard.

## 1. Working rules
- Read `PROJECT_SPEC.md`, `DESIGN_SYSTEM.md`, `DATABASE.md`, `API_SPEC.md`, and `IMPLEMENTATION_PLAN.md` before coding.
- Implement the agreed requirements as written. Do not add unrequested features such as checkout, payments, subscriptions, online ordering, public admin registration, product search, related products, or product-page WhatsApp buttons.
- Do not invent real products, categories, company claims, contact details, addresses, social links, or business history. Use clearly marked placeholders only where needed and make them editable through the admin dashboard.
- The user will add the real categories and products later through the dashboard. The initial catalogue may be empty.
- Preserve the supplied SHAMS logo as-is. Do not redesign, recolor, distort, crop, or recreate it. Locate the provided logo asset in the project files if available; if it is not available, create a clearly named placeholder asset location and ask the user to provide the logo rather than inventing one.
- Keep the design clean, minimal, responsive, and light-mode only. Use the brand palette in `DESIGN_SYSTEM.md` as approximate starting values; refine from the actual logo asset when available.
- Use Angular for the frontend, Spring Boot with Java 21 for the backend, PostgreSQL for persistence, and Cloudinary for image storage.
- Use VS Code-friendly project structure, clear naming, readable code, and maintainable architecture.

## 2. Before implementation
1. Inspect the existing workspace and preserve useful files.
2. Check installed toolchain versions and report anything missing. Do not silently replace the agreed stack.
3. Create a root README with setup instructions and `.env.example` files.
4. If any essential value is unavailable (database credentials, Cloudinary credentials, admin initial password, domain account access), create the required configuration placeholders and continue with everything that can be implemented safely.
5. Do not expose secrets in source control, logs, frontend bundles, screenshots, or documentation.

## 3. Architecture and security
- Keep frontend and backend separated, preferably `/frontend` and `/backend`.
- Backend layers: controller, service, repository, entity, DTO, mapper, validation, config, security, exception handling.
- Use DTOs rather than exposing JPA entities directly.
- Validate all incoming data on the backend.
- Configure CORS explicitly for the frontend origin(s).
- Use Spring Security for admin authentication. Implement an actual persistent Admin entity/repository or an equally explicit persistent authentication store. Spring Security alone does not create admin accounts or database tables.
- There must be exactly one admin account in the intended production setup. No public admin sign-up endpoint or UI.
- Provide a secure one-time bootstrap process (for example, environment-configured initial admin credentials on first startup, or a documented command-line setup command). Hash passwords with a modern password encoder such as BCrypt. Never store plaintext passwords.
- Protect every `/api/admin/**` endpoint. Use short-lived access tokens and a safe token strategy; do not store long-lived sensitive tokens insecurely. Document the chosen implementation and security trade-offs.
- Add sensible upload limits, accepted image MIME types, server-side validation, and safe error responses.
- Do not commit `.env`, real credentials, database dumps, or Cloudinary secrets.

## 4. Implementation expectations
- Build the complete public website, admin dashboard, backend APIs, persistence, and image upload integration.
- Make the site bilingual (Arabic/English), with correct RTL/LTR layout and translated UI strings. Store editable content fields in both languages.
- Make the site responsive for mobile, tablet, and desktop.
- All public categories/products must come from the API/database. Do not hardcode production catalogue entries.
- Add loading, empty, success, and error states to data-driven pages.
- Use accessible labels, keyboard-operable controls, semantic HTML, and adequate contrast.
- Add automated tests for important backend services/controllers and frontend components/services.
- Add database migrations (Flyway or Liquibase; choose one and use consistently).
- Include sample/demo data only if clearly identified as optional development seed data; production must not be populated with invented catalogue content.

## 5. Image lifecycle
- Browser uploads image files to the Spring Boot backend.
- Backend validates the file and uploads it to Cloudinary using server-side credentials.
- Save Cloudinary secure URL and public ID in PostgreSQL.
- Never expose Cloudinary API secret in Angular.
- When replacing/deleting an image, coordinate database and Cloudinary operations safely. Avoid deleting a Cloudinary asset before confirming the database operation can complete; handle failures and document cleanup/retry behavior.
- Support multiple images per product, a main image, and image ordering.

## 6. Completion
- Follow the phases and acceptance criteria in `IMPLEMENTATION_PLAN.md`.
- Run builds, migrations, and tests where possible. Do not claim a command succeeded unless it actually did.
- At the end, report: implemented features, files created, commands run and their results, configuration still needed from the user, known limitations, and exact local run instructions.
- Do not deploy, buy a domain, create paid services, or incur charges without explicit user approval. Prepare deployment-ready configuration and a deployment guide instead.
