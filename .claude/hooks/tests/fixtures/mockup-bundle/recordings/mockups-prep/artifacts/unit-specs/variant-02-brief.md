# Variant 02 brief: harbor-dispatch

Harborview Plumbing as the dispatch desk that answers in person. A photo-led page with deep harbor-blue and ink bands, where the callback request sits right under the hero because most visitors have a problem now.

## Structure

Section order (page order, each a `data-section`): `header`, `hero`, `contact`, `services`, `testimonials`, `about`, `footer`.

- `header`: logo and phone number over the hero photo, transparent at the top, turning solid `ink` once the page scrolls. A "Request a callback" button sits in the header at every breakpoint.
- `hero`: full-bleed van photo with the `hero` surface laid over it at partial opacity for contrast, headline and support line bottom-left. Primary action "Request a callback", secondary click-to-call.
- `contact`: placed directly under the hero as a wide dispatch strip on `bg-surface-paper`: phone number large, a one-line callback form (name, phone, what needs fixing), and the service window.
- `services`: the bathroom renovation photo as a wide band, then the three service paragraphs in a three-column row (stacked on mobile) on `canvas`.
- `testimonials`: on `ink`, the two quotes side by side with large quote marks in accent-on-dark.
- `about`: team photo full-width left half, the three trust paragraphs right half, on `canvas`.
- `footer`: on `hero` surface, logo, phone, service window, and a final callback button.
- On mobile (below 768px) a fixed bottom bar with "Call" and "Request a callback" stays visible; it never blocks scrolling and leaves content padding so nothing is covered.

Layouts to avoid: the ledger-style split hero and ruled rows of variant 01, card grids of icon tiles, carousels, bento grids.

## Type

Condensed, sturdy headings for a work-truck voice: Barlow Condensed (Google) at 600 weight for headings, IBM Plex Sans (Google) for body and UI. Larger contrast in scale: hero headline about 4.5rem desktop, 2.75rem mobile, uppercase off; section headings near 2.25rem. Phone numbers set in tabular figures.

## Colour

Strong banding: `hero` surface over the hero photo and in the footer, `ink` for testimonials and the scrolled header, `paper` for the contact strip, `canvas` for services and about. Accent-filled callback buttons with `onAccent` text on every surface. Links use each surface's own `link` role (`accentOnDark` on ink and hero). Secondary green appears only as a small "on call now" status dot beside emergency text. Semantic colours only for form validation.

## Imagery

Photos are edge-to-edge and large, no frames or captions, so the real van, crew, and finished work carry the page. Placement:

- `hero`: `assets/photos/home/van-exterior-4b69f879.webp` (primary, dominant, full-bleed).
- `services`: `assets/photos/home/bathroom-renovation-8f9a74e1.webp` as a wide band.
- `about`: `assets/photos/home/team-at-work-ad96558a.webp` filling half the section width.

All photos are 1920x1280 landscape: `object-fit: cover` with explicit width and height, `loading="lazy"` below the fold. Logo from `assets/logo.svg` in header and footer.

## Motion

What moves: the header changes from transparent to solid `ink` and shrinks slightly as the page scrolls, and the hero photo drifts a few pixels slower than the page. Why: it signals the dispatch bar staying with you while you read, without delaying the call action. Driver: CSS scroll-driven animation (`animation-timeline: scroll()`) behind an `@supports` check, with a passive scroll listener path otherwise. The header is readable and solid enough for contrast with JS off. `prefers-reduced-motion: reduce` turns off the parallax and transition. Distinct from variant 01: motion is on the header and hero photo, tied to scroll position, with no section reveals.

## Fonts

No client fonts are supplied (`primitive.typography.client_fonts.fonts` is empty) and no licensed local files or granted hosted kits are available. Variant-chosen fonts: Barlow Condensed and IBM Plex Sans from Google Fonts. Declare both in the `font-delivery` note.

## Avoids

- Side-tab accents, gradient text, generic AI colour palettes (purple-blue gradients), overused fonts (Inter, Roboto, Poppins, Montserrat), grey text on coloured backgrounds.
- Custom cursors, scroll lock, preloaders.
- Stock or placeholder imagery and external image URLs.
- Icon-tile service grids and "trusted by" logo strips the business does not have.
- Dark overlays so heavy that the real photo is unreadable.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external photo URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.

## Industry frame

Plumbing visitors often arrive with an urgent problem and decide in seconds whether to call. They look for the company name, services, service area, and hours above the fold, a click-to-call number and a callback request available everywhere, and trust proof: licensing and insurance, years in business, written quotes, guarantees, specific reviews, and real photos of the team and vans instead of stock models. Short forms (name, phone, need) convert better. Agency-style experimental layouts, hidden navigation, and decorative motion that delays the call action do not fit.

For this variant: the callback strip sits directly under the hero for the urgent visitor, the header and the mobile bottom bar keep the callback and call actions in view, emergency on-call text is surfaced in services, and trust proof (reviews, then licensing and guarantee) follows for visitors who keep reading.
