# SHAMS Printing Website — Product & Functional Specification

## 1. Project overview
Build a bilingual public website and private content-management dashboard for **SHAMS Printing**. The public site presents the printing company, its categories, products, selected work, and contact information. The owner/admin maintains all catalogue and website content through a protected dashboard.

The website is primarily a digital catalogue and company profile. It is not an e-commerce store.

## 2. Explicit exclusions
Do not implement:
- Shopping cart, checkout, online orders, online payments, payment gateway, subscriptions, or customer accounts.
- Public admin registration or multiple admin accounts.
- Product search bar on the public site.
- Related-products section on product details.
- WhatsApp/contact button on product details.
- Separate About Us page.
- Dark mode.
- Draft/publish workflow. Products and categories use Active/Inactive status instead.

## 3. Technology
- Frontend: Angular (use a current stable version compatible with the available environment).
- Backend: Spring Boot, Java 21.
- Database: PostgreSQL.
- Image storage: Cloudinary.
- Development IDE: Visual Studio Code.
- Production: deployment-ready architecture with a new domain to be purchased later. Do not buy a domain or deploy without approval.

## 4. Brand and visual direction
- Brand/site name: SHAMS Printing.
- Use the supplied official logo without altering it.
- Style: Clean & Minimal.
- Theme: Light mode only.
- Approximate palette to start with (refine by sampling the supplied logo when available):
  - Mustard gold: `#D89A26`
  - Dark teal: `#1E727C`
  - Burnt orange: `#D85E31`
  - Warm ivory: `#FAF4EE`
  - Dark brown: `#51463D`
- Use generous whitespace, clear typography, restrained accents, and strong product photography.
- Arabic and English fonts must be readable. Arabic pages use RTL; English pages use LTR.
- Responsive layouts for desktop, tablet, and mobile.

## 5. Public website pages

### 5.1 Global navigation
- Sticky navbar.
- Official logo.
- Links: Home, Categories, About (anchor to the short About section on Home), Contact (anchor to Contact section on Home).
- Language switcher: AR / EN.
- No public search bar.
- In Arabic: RTL layout and appropriate navigation order. In English: LTR.
- Keep the selected language while navigating; persist it locally in a simple, privacy-conscious way.

### 5.2 Home page
Sections in this order:

1. **Sticky Navbar**
2. **Split Hero**
   - Text on one side and one large professional image on the other.
   - One static image, not a hero slider.
   - Editable Arabic and English headline/subheadline and CTA label through admin settings.
   - CTA navigates to Categories.
   - Hero image is editable through the admin dashboard.
3. **Short About Us**
   - Short bilingual company introduction and one image.
   - Editable from Website Settings.
   - This is not a separate About page.
4. **Our Work / Featured Products**
   - Show only active products manually selected as featured by the admin.
   - Admin controls selection using a `Show on Homepage / Featured` toggle.
   - Product cards use the product main image and product name.
   - Unfeatured products remain visible in their category listing.
   - If no products are featured, show a clean empty state or hide the section; do not show fabricated examples.
5. **Why Choose Us**
   - Four icon-based benefits:
     1. Printing quality
     2. Variety of products/services
     3. Attention to detail
     4. Speed of execution
   - Bilingual title and descriptions editable from admin. Icons can use a controlled icon set.
   - Do not invent unsupported claims, awards, certifications, or guarantees.
6. **Contact**
   - Display phone number, WhatsApp, Instagram, Facebook, and store location/address.
   - All values editable through Website Settings.
   - Phone and WhatsApp links should be clickable; social links open their respective destinations safely.
   - Display a map/location link using the admin-provided Google Maps URL. Do not invent a street address or coordinates.
7. **Footer**
   - Official logo, useful navigation links, contact details, and copyright line.
   - Bilingual.

### 5.3 Categories page
- Separate page opened from navbar.
- Categories are loaded dynamically from the backend.
- Display large category images with category name underneath the image; no text overlay.
- Clean grid: 3 columns on desktop, 2 columns on mobile (adapt for tablet).
- Subtle hover/focus effect.
- Clicking a category opens its product listing.
- Only active categories appear publicly.
- Admin controls category image, bilingual name/description, active status, and display order.
- If there are no active categories, show a polished empty state.

### 5.4 Category product listing
- Show category name and optional bilingual description.
- Display active products in an organized product grid.
- Each card: main image, product name, optional short description, and a clear View Details affordance.
- No search bar and no checkout/order controls.
- If the category has no active products, show an empty state.
- Products should be ordered by admin display order, with a sensible fallback such as newest first.

### 5.5 Product details page
- Product images displayed in a horizontal image carousel/slider, side by side.
- Support arrow navigation and touch swipe on mobile; keyboard accessibility where practical.
- Display product name, full description, and category breadcrumb/name.
- No WhatsApp/contact button.
- No Related Products section.
- No price or purchase workflow unless the owner explicitly requests it in a future scope change.
- Product image order and main image are controlled from admin.
- If only one image exists, show it without unnecessary slider controls.

## 6. Admin dashboard

### 6.1 Authentication
- Exactly one admin account for the intended production setup.
- Admin login page only; no public sign-up.
- Secure logout and protected routes.
- Password hashed on backend.
- Initial account created through secure first-run bootstrap process, not a public registration form.

### 6.2 Dashboard layout
- Clean, minimal admin interface using the brand palette.
- Sidebar navigation and main content area.
- Sidebar items:
  - Dashboard
  - Categories
  - Products
  - Our Work / Featured Products
  - Website Settings
  - Logout
- Responsive sidebar (collapsible/drawer on small screens).

### 6.3 Dashboard overview
Show:
- Total number of categories.
- Total number of products.
- Recently added products.
- Featured products currently selected for Our Work.
- Quick actions to add a category or product.
- Use real API data, not hardcoded counters.

### 6.4 Category management
Admin can:
- Create, view, edit, activate/deactivate, reorder, and delete categories.
- Enter Arabic and English name and optional descriptions.
- Upload/change category image.
- See validation errors and confirmation before destructive actions.
- Prevent accidental loss of products: when deleting a category with products, either block deletion with a clear message or require an explicit reassignment/delete workflow. Prefer blocking until products are reassigned or removed.

### 6.5 Product management
Admin can:
- Create, view, edit, activate/deactivate, reorder, and delete products.
- Select a category.
- Enter Arabic and English name and descriptions.
- Toggle Featured / Show on Homepage.
- Upload multiple images in one operation.
- Select exactly one main image.
- Reorder images.
- Replace or delete individual images.
- View upload progress and errors.
- No Draft state.
- Validate that a product belongs to an existing category.
- A product can be active but not featured; it remains in its category listing.

### 6.6 Our Work management
- Provide a focused interface or a filtered view to select/unselect products as Featured.
- Use the same product `isFeatured` field; avoid duplicate sources of truth.
- Only active featured products are shown publicly.
- If an admin deactivates a featured product, it should automatically disappear from public Our Work while retaining its featured selection unless the product is deleted.

### 6.7 Website Settings
Admin can edit:
- Hero headline and supporting text (Arabic/English).
- Hero CTA label (Arabic/English).
- Hero image.
- Short About Us text (Arabic/English) and image.
- Why Choose Us section title and four benefit titles/descriptions (Arabic/English) and icons.
- Phone number.
- WhatsApp number (store in normalized international format where possible).
- Instagram URL.
- Facebook URL.
- Store address (Arabic/English).
- Google Maps URL.
- Optional footer text (Arabic/English).
- Validate URLs and phone values.
- If a setting is missing, use a graceful fallback; never fabricate real contact data.

## 7. Content, localization, and behavior
- All public UI strings available in Arabic and English.
- All admin-editable marketing content stored in both languages.
- Set document language and direction correctly (`lang`, `dir`).
- Language switch must keep the visitor on the equivalent page where feasible.
- Format dates/numbers appropriately for the selected locale.
- Ensure forms have labels and validation messages in both languages.

## 8. Non-functional requirements
- Security: protected admin APIs, password hashing, input validation, safe file upload, no exposed secrets.
- Performance: optimized image sizes/format where practical, lazy-load below-the-fold images, pagination for admin lists if needed.
- Accessibility: keyboard navigation, visible focus states, semantic headings, alt text, contrast, accessible carousel controls.
- Reliability: clear loading/error/empty states; backend exception handling; safe image cleanup.
- SEO: page titles, descriptions, canonical-ready URLs, Open Graph metadata, sitemap/robots guidance for deployment.
- Maintainability: modular Angular features, layered Spring Boot architecture, database migrations, tests, README.
