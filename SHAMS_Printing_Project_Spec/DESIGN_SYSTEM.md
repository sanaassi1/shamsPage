# SHAMS Printing — Design System

## Brand
- Name: SHAMS Printing.
- Official logo: use supplied asset unchanged. Preserve aspect ratio and clear space.
- Visual direction: Clean & Minimal.
- Theme: Light only.

## Color tokens
Starting approximations only; sample the official logo asset to refine if it is available.
- `--color-gold: #D89A26`
- `--color-teal: #1E727C`
- `--color-orange: #D85E31`
- `--color-ivory: #FAF4EE`
- `--color-brown: #51463D`
- `--color-white: #FFFFFF`
- `--color-text: #292725`
- `--color-muted: #77716B`
- `--color-border: #E8E2DC`
- `--color-surface: #FFFFFF`
- `--color-page: #FCFAF7`

Use gold, teal, and orange as accents, not as large competing blocks. Prioritize readability and product photography.

## Typography
- Choose reliable Arabic and Latin font families with suitable weights.
- Use consistent type scale and line heights.
- Avoid overly decorative fonts for body text.
- Ensure Arabic punctuation, alignment, and mixed Arabic/English labels render correctly.

## Layout
- Center content in a responsive max-width container.
- Generous whitespace and consistent spacing scale.
- Product/category grids should have consistent card dimensions and image ratios.
- Use subtle borders/shadows only where they improve grouping.
- Rounded corners should be modest and consistent.

## Components
- Sticky navbar with logo, navigation, and AR/EN switcher.
- Split hero with text and one static image.
- Minimal section headings.
- Category cards: large image, category name below; no overlay text.
- Product cards: main image, name, optional short description, View Details.
- Product detail carousel: horizontal image rail, arrows, swipe support, accessible controls.
- Four Why Choose Us icon features.
- Contact links with clear icon/label treatment.
- Admin sidebar with clear active state and responsive drawer.
- Forms with visible labels, helper text, validation, and loading states.
- Confirm dialogs for destructive actions.

## Responsive behavior
- Desktop: 3-column category grid; product grid adapts to available width.
- Mobile: 2-column category grid where comfortable; collapse to 1 column on very narrow screens if needed.
- Navbar collapses into accessible mobile navigation.
- Admin sidebar becomes a drawer/collapsible menu.
- Carousels support touch gestures and have visible controls.

## Interaction
- Use restrained hover and focus transitions.
- Respect reduced-motion preferences.
- All interactive controls must be keyboard accessible.
- No dark-mode toggle or dark theme implementation.
- No autoplay for product carousel; user controls movement.
- Hero is a single static image, not a slider.

## Image handling
- Use Cloudinary secure URLs.
- Use responsive image transformations / modern formats where practical.
- Lazy-load images outside the initial viewport.
- Use meaningful alt text from bilingual product/category names.
- Preserve original image proportions; avoid stretching.
