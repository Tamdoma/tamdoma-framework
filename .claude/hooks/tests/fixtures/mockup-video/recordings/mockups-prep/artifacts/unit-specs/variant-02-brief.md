# Variant 02 — Harbor Signal

Harborview Plumbing as a clear, practical service desk: a structured, card-and-panel homepage that gets the visitor to "someone will call me back" fast, then earns trust with proof. Calm and orderly, never loud. Business type: plumbing contractor.

## Structure

Section order (page order, each a `data-section`): `header`, `hero`, `contact`, `services`, `testimonials`, `tour`, `about`, `footer`.

Action first: right after the hero comes a compact contact band (callback request plus phone and service window), then services, then customer words, then the narrated tour, and the shop story with the silent clip closes the page before the footer. Layout is a modular grid: the hero is a split panel (copy and callback button on a solid panel over the left of the video at 1024px+, stacked full-width at 375px/768px). Services are a three-column grid at 1024px+, two at 768px, one at 375px. The tour is a wide framed player with the description beside it.

The request-a-callback CTA appears in the hero panel, in the contact band, and in a sticky bottom bar on mobile (375px and 768px) holding "Call (555) 014-7788" (`tel:` link) and "Request a callback". Logo at left of a solid header.

Layouts to avoid: the long single reading column used by variant 01, story-first ordering, zig-zag image/text rows, oversized editorial serif display type, agency/portfolio experimental layouts (horizontal scroll, collage overlap, marquee).

## Type

Utility hierarchy. A sturdy grotesque or humanist sans for both headings and body, contrast carried by weight and size, not by a second family. Headings semibold, hero at clamp(2rem, 4.5vw, 3.25rem); body 1rem–1.0625rem; tabular figures for the phone number and hours. Section labels as small brand-primary sans text above headings. Testimonials in body sans at regular weight inside cards with the attribution in semibold.

## Colour

Brand-primary led. `bg-surface-hero` (primary 500) for the hero panel and the contact band, so the action areas share one saturated colour; `bg-surface-canvas` for services and tour; `bg-surface-paper` for testimonials; `bg-surface-ink` for the about section and footer, giving the closing shop story a deep, settled tone. The callback button is filled accent (`brand.accent` with `onAccent` white text) on light surfaces and uses `accentOnDark` outline or a light fill on hero/ink surfaces with contrast at or above 4.5:1. Secondary green marks the guarantee and "licensed and insured" chips. Every surface binds its `surface_foreground` roles.

## Imagery

Real staged photos only, referenced by their `assets/…` delivered paths:

- `assets/videos/hero/bg-loop-0e4eb514.webp` is the hero poster behind the background video (see hard requirements).
- `assets/photos/home/van-exterior-4b69f879.webp` — primary image in the contact band, wide crop, "on the road in Harrison".
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp` — dominant proof tile inside the services grid next to the remodels card.
- `assets/photos/home/team-at-work-ad96558a.webp` — in the about section on the ink surface, framed beside the silent clip and the shop story.
- Logo: `assets/logo.svg` in the header and footer (`assets/photos/logos/logo-54d079bb.png` is the staged raster copy if a raster is needed).

Photos use a consistent medium radius and a subtle shadow on light surfaces, none on dark. No filters, no stock, no placeholders, no external URLs.

## Motion

What moves: the hero background loop (contract controller), and small interaction feedback: card lift and shadow on hover/focus for service cards, button press states, and the mobile sticky bar sliding in once the hero's callback button scrolls out of view. Why: this variant is about getting help quickly; motion confirms interactivity and keeps the callback within reach. Driver: CSS transitions for hover/focus; one IntersectionObserver on the hero CTA toggles the sticky-bar class. The sticky bar is visible by default without JS (static at the bottom) and under reduced motion it appears without sliding. No scroll reveals on content. Distinct from variant 01: interaction-driven and functional rather than scroll-paced and editorial.

## Fonts

No client fonts are supplied (`primitive.typography.client_fonts.fonts` is empty) and no licensed local or hosted-kit fonts are staged. The variant chooses its own fonts from Google Fonts or system stacks, e.g. a single sturdy sans family (Figtree, Atkinson Hyperlegible, or Red Hat Text) used across headings and body. Declare every family used in the `<script type="application/json" id="font-delivery">` note.

## Avoids

- Side-tab accent bars on cards, gradient text, generic AI purple/teal palettes, overused fonts (Inter, Poppins, Montserrat), grey text on coloured backgrounds.
- Fake urgency (countdowns, flashing emergency banners, fake "techs available" counters).
- Identical stock icon grids; use short real copy instead of icons where icons add nothing.
- Custom cursors, scroll lock, preloaders.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external media URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.
- req-4: Every homepage variant must embed the bg-loop video (data-use-id="bg-loop") as a muted hero background behind the hero section, wired with the kit/video-playback.md verbatim background controller (user pause persists across scroll re-entry; a denied play() reveals native controls and the always-visible data-video-toggle button). Emit the contract's controller script verbatim per page; adapt only the toggle markup/styling; the toggle keeps data-video-toggle bound to the use_id. Staged values: `data-src="assets/videos/hero/bg-loop-0e4eb514.mp4"`, `poster="assets/videos/hero/bg-loop-0e4eb514.webp"`, `muted playsinline loop preload="none"`, no `src`, no `autoplay`.
- req-5: Every homepage variant must embed the intro-clip video (data-use-id="intro-clip") as a visitor-started content video with its English captions track in the tour section. Staged values: `src="assets/videos/tour/intro-clip-f91f0815.mp4"`, `poster="assets/videos/tour/intro-clip-f91f0815.webp"`, `controls preload="metadata"`, `<track kind="captions" src="assets/videos/tour/intro-clip-f91f0815-en.vtt" srclang="en" label="English">`, never `autoplay`, never `muted`.
- req-6: Every homepage variant must embed the silent-tour video (data-use-id="silent-tour") as a silent content clip in the about section, rendered with its declared text alternative. Staged values: `src="assets/videos/tour/silent-tour-b0417c1c.mp4"`, `poster="assets/videos/tour/silent-tour-b0417c1c.webp"`, `controls preload="metadata"`, no caption track (none staged); render inline beside it: "A silent sweep of the shop floor: parts wall, tool benches, and the service bay at rest."

## Industry frame

Plumbing visitors often arrive mid-problem on a phone and want the number and a way to get help immediately. For this variant: the hero names the service and Harrison with the callback button in the first screen, the contact band follows directly, a sticky mobile bar keeps call and callback within reach, and trust signals (40 years, licensed and insured, written quotes, two-year guarantee, real customer quotes, hours and service area) sit as compact chips and cards near the action areas. Services and contact are in the navigation. Mobile-first, fast, no heavy libraries.
