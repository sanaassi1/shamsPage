# SHAMS Printing — Implementation Plan & Acceptance Criteria

Implement in phases. Keep the project runnable at the end of each phase.

## Phase 0 — Workspace inspection and setup
- Inspect the workspace and logo asset.
- Verify Java 21, Node.js, Angular CLI, PostgreSQL availability.
- Create `/frontend` and `/backend`.
- Add root README and environment examples.
- Do not buy a domain or create paid services.

Acceptance:
- Clear prerequisites and setup steps documented.
- No secrets committed.
- Logo asset preserved if present.

## Phase 1 — Backend foundation
- Create Spring Boot application.
- Configure PostgreSQL through environment variables.
- Add migrations.
- Implement entities, repositories, DTOs, services, controllers.
- Add validation and centralized exception handling.
- Implement Admin persistence and secure first-run bootstrap.
- Configure Spring Security and protected admin endpoints.

Acceptance:
- Backend starts with configured database.
- Migrations apply cleanly.
- No public admin registration.
- Protected endpoint rejects unauthenticated requests.
- Passwords are hashed.

## Phase 2 — Cloudinary image integration
- Implement backend Cloudinary service.
- Add secure upload endpoints for category, product, hero, and About images.
- Persist secure URL and public ID.
- Implement multiple product images, main image selection, ordering, deletion/replacement.
- Handle failed uploads and cleanup safely.

Acceptance:
- Cloudinary credentials are read only by backend from environment.
- Multiple images can be uploaded to one product.
- Exactly one main image is selected when images exist.
- No Cloudinary secret appears in frontend code or API responses.

## Phase 3 — Public Angular website
- Build global layout, sticky navbar, language switcher, footer.
- Implement Home page sections in agreed order.
- Implement Categories page and category product listing.
- Implement Product details horizontal carousel.
- Connect all content to backend APIs.
- Add RTL/LTR, responsive behavior, loading/error/empty states.

Acceptance:
- All public catalogue data comes from backend.
- Arabic and English both work on all public pages.
- Categories page shows large images with names underneath.
- Product details carousel works with arrows and mobile swipe.
- No search, cart, checkout, payment, product-page contact button, or related-products section.

## Phase 4 — Admin Angular dashboard
- Implement login/logout and route guards.
- Build responsive sidebar and dashboard overview.
- Implement category CRUD and status/order/image management.
- Implement product CRUD, category assignment, active status, featured toggle.
- Implement multiple image upload, main image selection, ordering, deletion.
- Implement Our Work selection view.
- Implement Website Settings forms.

Acceptance:
- Only authenticated admin can access dashboard and admin APIs.
- Dashboard counts and lists use real backend data.
- Admin can create/edit/deactivate/delete categories and products.
- Admin can upload multiple images and select main image.
- Admin can update all agreed bilingual content and contact details.

## Phase 5 — Testing, quality, and hardening
- Backend unit/integration tests for authentication, CRUD, filtering, image metadata, settings.
- Frontend tests for key pages, services, language behavior, forms, route guards.
- Run formatter/linter/build.
- Check accessibility, responsive layouts, loading/empty/error states.
- Review security, CORS, upload limits, validation, and secret handling.

Acceptance:
- Builds and tests run; report actual results.
- No high-severity known security issue left undocumented.
- No invented business information or production catalogue data.

## Phase 6 — Deployment readiness
- Add production configuration examples.
- Document hosting requirements for Angular, Spring Boot, PostgreSQL, and Cloudinary.
- Document DNS and HTTPS setup for a new domain.
- Include backup and migration guidance.
- Provide a deployment checklist.

Acceptance:
- Deployment guide is complete.
- Domain purchase and deployment are not performed without explicit approval.
- User receives exact steps and a list of required credentials/secrets.

## Final handoff
Provide:
- Project architecture overview.
- How to run frontend and backend locally.
- Database setup and migration instructions.
- How to bootstrap the first admin securely.
- How to configure Cloudinary.
- How to build and test.
- Deployment checklist.
- Any remaining decisions or manual actions required from the user.
