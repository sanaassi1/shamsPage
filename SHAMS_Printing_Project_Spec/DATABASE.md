# SHAMS Printing — Database Design

Use PostgreSQL with Flyway or Liquibase migrations (choose one consistently). Use UUID or identity-based primary keys consistently; UUID is recommended for public-facing identifiers.

## 1. Admin
`admins`
- `id` (PK)
- `username` (unique, not null)
- `password_hash` (not null)
- `created_at`
- `updated_at`
- `enabled`

Production rule: exactly one intended admin account. No public admin registration. Enforce bootstrap logic so it does not create duplicate admins.

## 2. Category
`categories`
- `id` (PK)
- `name_ar` (not null)
- `name_en` (not null)
- `description_ar` (nullable)
- `description_en` (nullable)
- `image_url` (not null or nullable until populated)
- `image_public_id` (nullable)
- `is_active` (boolean, default true)
- `display_order` (integer, default 0)
- `created_at`
- `updated_at`

Relationship: Category 1 — many Products.

## 3. Product
`products`
- `id` (PK)
- `category_id` (FK to categories, not null)
- `name_ar` (not null)
- `name_en` (not null)
- `description_ar` (nullable)
- `description_en` (nullable)
- `is_featured` (boolean, default false)
- `is_active` (boolean, default true)
- `display_order` (integer, default 0)
- `created_at`
- `updated_at`

Only active products are public. Only active + featured products appear in Our Work.

## 4. Product images
`product_images`
- `id` (PK)
- `product_id` (FK to products, not null, ON DELETE CASCADE)
- `image_url` (not null)
- `cloudinary_public_id` (not null)
- `is_main` (boolean, default false)
- `display_order` (integer, default 0)
- `created_at`

Rules:
- A product can have many images.
- Exactly one main image when at least one image exists.
- Use a transaction/consistent service logic to ensure only one main image per product.
- Main image should be used in cards and featured product cards.
- Product details carousel uses all images ordered by `display_order`.
- Consider a partial unique index or service-level transactional enforcement for one main image per product.

## 5. Website settings
Use either a single-row `website_settings` table with JSONB sections or normalized tables. Prefer a typed, maintainable design. One possible normalized structure:

`website_settings`
- `id` (PK; enforce one settings row)
- `hero_headline_ar`, `hero_headline_en`
- `hero_subtitle_ar`, `hero_subtitle_en`
- `hero_cta_ar`, `hero_cta_en`
- `hero_image_url`, `hero_image_public_id`
- `about_text_ar`, `about_text_en`
- `about_image_url`, `about_image_public_id`
- `why_title_ar`, `why_title_en`
- `footer_text_ar`, `footer_text_en`
- `phone`
- `whatsapp_number`
- `instagram_url`
- `facebook_url`
- `address_ar`, `address_en`
- `google_maps_url`
- `updated_at`

`why_choose_us_items`
- `id` (PK)
- `setting_id` (FK to website_settings)
- `icon_key` (validated from allowed icon set)
- `title_ar`, `title_en`
- `description_ar`, `description_en`
- `display_order`

Seed exactly four editable benefit records with neutral initial copy based on the agreed themes (quality, variety, attention to detail, speed). Keep wording editable and avoid unsupported factual guarantees.

## 6. Suggested indexes and constraints
- Unique index on `admins.username`.
- Index `products.category_id`, `products.is_active`, `products.is_featured`, and `display_order`.
- Index `categories.is_active` and `display_order`.
- Check constraints for non-empty required names.
- Foreign key from products to categories.
- Prevent deletion of category while products still reference it, or handle explicit reassignment before deletion.
- Ensure only one website settings row.
- Ensure a single main product image per product through transactional service logic and, if feasible, a partial unique index.

## 7. ERD summary
- Category 1 — N Product
- Product 1 — N ProductImage
- Admin is independent and authenticates dashboard access.
- WebsiteSettings 1 — N WhyChooseUsItem

Do not add customer, order, payment, subscription, or cart tables.
