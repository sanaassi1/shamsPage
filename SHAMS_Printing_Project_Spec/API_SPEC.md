# SHAMS Printing — API Specification

Base path: `/api`

Use JSON for normal requests/responses and `multipart/form-data` for image uploads. Return consistent error objects with a message, code, and field validation details where appropriate. Use DTOs and validation.

## Public endpoints

### Categories
- `GET /api/categories`
  - Return active categories ordered by `displayOrder`.
- `GET /api/categories/{id}`
  - Return one active category and optionally its active products, or use a separate products endpoint.

### Products
- `GET /api/products/featured`
  - Return active featured products for Home / Our Work.
- `GET /api/categories/{categoryId}/products`
  - Return active products for the selected active category, ordered by display order.
- `GET /api/products/{id}`
  - Return an active product, category summary, and ordered images.
- Optional pagination may be added for admin list endpoints. Do not implement public search.

### Website settings
- `GET /api/site-settings`
  - Return public website content and contact details, excluding private/admin data.

## Authentication
- `POST /api/auth/login`
  - Request: `{ "username": "...", "password": "..." }`
  - Response: authenticated session/token according to the selected secure strategy.
- `POST /api/auth/logout`
  - Invalidate the session/token where supported.
- `GET /api/auth/me`
  - Return current authenticated admin identity/status.
- No admin registration endpoint.

## Protected admin endpoints

### Categories
- `GET /api/admin/categories`
- `POST /api/admin/categories`
- `PUT /api/admin/categories/{id}`
- `PATCH /api/admin/categories/{id}/status`
- `PATCH /api/admin/categories/reorder`
- `DELETE /api/admin/categories/{id}`
  - Block deletion if products are still assigned, with a clear conflict response.

Category DTO fields: `nameAr`, `nameEn`, `descriptionAr`, `descriptionEn`, `imageUrl` (read-only in normal JSON if uploaded separately), `isActive`, `displayOrder`.

### Products
- `GET /api/admin/products`
- `GET /api/admin/products/{id}`
- `POST /api/admin/products`
- `PUT /api/admin/products/{id}`
- `PATCH /api/admin/products/{id}/status`
- `PATCH /api/admin/products/{id}/featured`
- `PATCH /api/admin/products/reorder`
- `DELETE /api/admin/products/{id}`

Product DTO fields: `categoryId`, `nameAr`, `nameEn`, `descriptionAr`, `descriptionEn`, `isFeatured`, `isActive`, `displayOrder`.

### Product images
- `POST /api/admin/products/{productId}/images`
  - Multipart upload; accept multiple image files in one request.
  - Backend validates and uploads to Cloudinary.
  - Return image metadata including `id`, `imageUrl`, `isMain`, and `displayOrder`.
- `PATCH /api/admin/products/{productId}/images/{imageId}/main`
  - Set selected image as the only main image.
- `PATCH /api/admin/products/{productId}/images/reorder`
  - Update image order.
- `DELETE /api/admin/products/{productId}/images/{imageId}`
  - Remove DB record and Cloudinary asset safely.
- `PUT /api/admin/products/{productId}/images/{imageId}`
  - Optional replacement endpoint if implemented; otherwise delete and upload replacement with safe cleanup behavior.

### Category image
- `POST /api/admin/categories/{categoryId}/image`
  - Upload/replace category image.
- `DELETE /api/admin/categories/{categoryId}/image`
  - Remove image if category image is optional; otherwise require replacement.

### Website settings
- `GET /api/admin/site-settings`
- `PUT /api/admin/site-settings`
  - Update editable bilingual content and contact/social settings.
- `POST /api/admin/site-settings/hero-image`
- `POST /api/admin/site-settings/about-image`

### Dashboard summary
- `GET /api/admin/dashboard/summary`
  - Return total categories, total products, recent products, and active featured products.

## API behavior and conventions
- Use correct HTTP status codes (200, 201, 204, 400, 401, 403, 404, 409, 413, 415, 500).
- Validate file type and size on backend; return 413 for too large and 415 for unsupported media.
- Never return password hashes or Cloudinary secrets.
- Public endpoints must filter inactive categories/products.
- Public Our Work must filter `isActive = true AND isFeatured = true`.
- Ensure category/product ownership consistency when editing product images.
- Add CORS allowlist through environment configuration.
- Document pagination and sorting conventions for admin lists.
