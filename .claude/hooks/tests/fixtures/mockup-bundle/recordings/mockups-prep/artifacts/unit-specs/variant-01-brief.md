# Variant 01 brief: harbor-ledger

Harborview Plumbing as a calm, well-kept shop ledger. A light, paper-and-ink page that reads like a written quote: plain facts, named people, real photos, and one clear way to get a callback.

## Structure

Section order (page order, each a `data-section`): `header`, `hero`, `about`, `services`, `testimonials`, `contact`, `footer`.

- `header`: logo left, the phone number and a "Request a callback" button right. The header is sticky so the callback button stays in view on every scroll position and at every breakpoint (on 375px it collapses to logo, hamburger, and a compact callback button; the callback button never hides inside the menu).
- `hero`: two-column split on desktop. Headline and support line left on the canvas surface, the van photo right in a tall framed crop. Primary action "Request a callback", secondary action a click-to-call link for (555) 014-7788. Stacks photo-below-text on mobile.
- `about`: a narrow reading column with the three trust facts set as a short ruled list beside the team photo.
- `services`: three plain rows, one per paragraph, separated by hairline rules, with the bathroom renovation photo as the single proof image for the remodel row.
- `testimonials`: two quotes set large on a paper band, attribution in small caps.
- `contact`: phone, callback form (name, phone, what needs fixing), and the service window, on the paper surface.
- `footer`: logo, phone, service window, service area.

Layouts to avoid: card grids of icon tiles, centered hero over a darkened full-bleed photo (that is variant 02 territory), carousels, side-by-side alternating zig-zag image rows.

## Type

Serif headings for a steady, established voice: Source Serif 4 (Google) for headings, Public Sans (Google) for body and UI. Modest scale: the hero headline is the only large element (about 3.5rem desktop, 2.25rem mobile); section headings stay near 1.75rem. Generous line height (1.6) and a 65ch measure for body copy. Small caps or letter-spaced labels mark section names like a ledger column.

## Colour

Mostly `bg-surface-canvas` with `bg-surface-paper` banding for testimonials and contact. Brand primary 500 to 700 for headings, rules, and the logo field. Accent is reserved for the callback button only (filled `brand.accent` with `onAccent` text) so the one action stands out. Links use the `link` role of the surface they sit on. No `ink` or `hero` surfaces except the footer on `ink`. Semantic colours only for form validation states.

## Imagery

Photos are framed, square-cornered, with a thin border-default rule and a short caption line underneath, like evidence pinned to a job sheet. Placement:

- `hero`: `assets/photos/home/van-exterior-4b69f879.webp` (primary, dominant: largest image on the page).
- `about`: `assets/photos/home/team-at-work-ad96558a.webp`.
- `services`: `assets/photos/home/bathroom-renovation-8f9a74e1.webp` beside the remodel row.

All photos are 1920x1280 landscape: use landscape crops, `object-fit: cover`, explicit width and height, `loading="lazy"` below the fold. Logo from `assets/logo.svg` in header and footer.

## Motion

What moves: section rules draw in from left to right and section content lifts 8px into place as each section enters the viewport. Why: it mirrors filling in a ledger line by line and keeps the calm tone. Driver: CSS scroll-driven animation (`animation-timeline: view()`) behind an `@supports` check, with a small IntersectionObserver path otherwise. Content is fully visible by default and only animated when the capability check or JS ran; `prefers-reduced-motion: reduce` disables all of it. Distinct from variant 02: slow, line-based reveals tied to reading, no moving header and no photo motion.

## Fonts

No client fonts are supplied (`primitive.typography.client_fonts.fonts` is empty) and no licensed local files or granted hosted kits are available. Variant-chosen fonts: Source Serif 4 and Public Sans from Google Fonts. Declare both in the `font-delivery` note.

## Avoids

- Side-tab accents, gradient text, generic AI colour palettes (purple-blue gradients), overused fonts (Inter, Roboto, Poppins, Montserrat), grey text on coloured backgrounds.
- Custom cursors, scroll lock, preloaders.
- Stock or placeholder imagery and external image URLs.
- Icon-tile service grids and "trusted by" logo strips the business does not have.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external photo URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.

## Industry frame

Plumbing visitors often arrive with an urgent problem and decide in seconds whether to call. They look for the company name, services, service area, and hours above the fold, a click-to-call number and a callback request available everywhere, and trust proof: licensing and insurance, years in business, written quotes, guarantees, specific reviews, and real photos of the team and vans instead of stock models. Short forms (name, phone, need) convert better. Agency-style experimental layouts, hidden navigation, and decorative motion that delays the call action do not fit.

For this variant: the sticky header keeps the phone number and callback button in view, the hero names Harrison and the 40-year history, the about section surfaces licensed and insured, written quotes, and the two-year guarantee, and the contact form asks only name, phone, and the problem.
