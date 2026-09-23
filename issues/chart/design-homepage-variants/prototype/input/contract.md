# Variant contract

You are building one homepage variant for a client to review. Your brief sets the direction. How you realise it is up to you. This contract only covers what the page must do.

## Inputs
- Brand facts: `input/brand.md`. Logo: `input/logo.svg`, `input/logo-light.svg`.
- Copy and navigation: `input/copy.md`.
- Motion reference, optional, read only if useful: `input/motion-reference.md`. These are examples, not a menu.
- Do not read other variant folders or other briefs.

## Output
- Your folder only: `index.html`, plus any relative CSS, JS, SVG or font files. Copy the logo files you use into your folder.
- Relative references only. No root-absolute paths ("/x.css").
- Allowed file types: .html .css .js .svg .png .jpg .webp .woff2 .woff .ttf.
- External requests: Google Fonts only. No other third-party scripts or styles. Use native CSS and the Web Animations API, or write your own JS.
- `notes.md`: 5-10 lines covering your direction in one sentence, the font delivery note, what you did for imagery, each piece of motion (what moves, what drives it, what reduced motion does), and anything in the brief you chose not to follow and why.

## The page must
- Use the copy from `copy.md`, with no invented claims, prices, results, credentials, testimonials or reviews. Show the fictional-business note.
- Booking buttons are demo only (`href="#book"` or similar).
- Work from 360px to 1440px wide.
- Let keyboard users reach the navigation, buttons and FAQ, with visible focus.
- Meet WCAG AA text contrast.
- Keep all content visible when JavaScript fails and when `prefers-reduced-motion: reduce` is set.
- Leave room for a review overlay the client uses to comment: no custom cursor that hides the real one, no scroll locking or scroll hijacking, no preloader covering the page.
- Run its signature motion in Chrome, Edge, Safari and Firefox. Where a CSS feature is missing in a browser (for example `animation-timeline` in Firefox), detect it and use a JS path.
