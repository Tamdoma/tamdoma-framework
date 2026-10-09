# Variant 02 — Shop Floor Story

Harborview Plumbing (plumbing contractor, Harrison). A warm, photo-led homepage that walks the visitor through the shop before asking for the call. Calm and competent, people first.

## Structure

Section order (page order, `data-section` ids): `header`, `hero`, `about`, `tour`, `testimonials`, `services`, `contact`, `footer`.

- `header`: centred logo with a compact nav below on desktop, hamburger on mobile. A floating "Request a callback" pill stays fixed bottom-right on every viewport so the CTA is always visible.
- `hero`: tall band (about 85vh) with the bg-loop video filling it behind the copy. Copy sits bottom-left on a paper panel that overlaps the video edge, so text never sits directly on moving footage.
- `about`: story first. Team-at-work photo large on the left, about copy right, then the silent-tour video beneath in a wide strip with its text alternative set beside it as a visible description.
- `tour`: owner-narrated intro-clip on an ink band, video left and the tour paragraph right.
- `testimonials`: two quotes stacked, bathroom-renovation photo as a full-width proof band between them.
- `services`: a compact two-column list with short headings, emergency line highlighted.
- `contact`: closing callback block with phone, promise, service window, and a short callback form.
- `footer`: logo, phone, hours, area.

Layouts to avoid: top-loaded contact strip (variant 01 uses it), rule-separated ledger rows, three-card icon grids, carousels, agency-style experimental layouts.

## Type

A humanist serif for headings (for example Google "Source Serif 4" or "Literata") paired with a plain sans for body (for example "Source Sans 3"). Larger scale than variant 01: hero headline around 3.75rem desktop / 2.5rem mobile. Quotes set in the serif italic. Line length 55–65ch.

## Colour

Paper (`bg-surface-paper`) as the warm base for story sections. Canvas for services and contact. Ink (`bg-surface-ink`) for the tour band. Hero blue (`bg-surface-hero`) only for the footer. Accent orange for the floating callback pill and form submit. Secondary green for small trust marks.

## Imagery

Real staged photos only, referenced by their `assets/…` delivered paths:
- `assets/photos/home/van-exterior-4b69f879.webp`: header band / hero edge context (README: hero and header backgrounds).
- `assets/photos/home/team-at-work-ad96558a.webp`: primary image in `about` (README: about and trust).
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp`: full-width proof band in `testimonials` (README: gallery and proof).
Soft 12px radius, generous size, no filters.

Videos (from `assets/provenance.json` `video_groups[]`, markup per `kit/video-playback.md`):
- `bg-loop` background in `hero`: `data-src="assets/videos/hero/bg-loop-0e4eb514.mp4"`, `poster="assets/videos/hero/bg-loop-0e4eb514.webp"`, `muted playsinline loop preload="none"`, no eager `src`, no `autoplay`.
- `intro-clip` content in `tour`: `src="assets/videos/tour/intro-clip-fd29610d.mp4"`, `poster="assets/videos/tour/intro-clip-fd29610d.webp"`, `controls preload="metadata"`, `<track kind="captions" src="assets/videos/tour/intro-clip-fd29610d-en.vtt" srclang="en" label="English">`.
- `silent-tour` content in `about`: `src="assets/videos/tour/silent-tour-c63003d4.mp4"`, `poster="assets/videos/tour/silent-tour-c63003d4.webp"`, `controls preload="metadata"`, text alternative rendered visibly beside it: "A silent sweep of the shop floor: parts wall, tool benches, and the service bay at rest."

## Motion

The story photos reveal with a gentle scroll-linked clip-path wipe (native `animation-timeline: view()` when supported, IntersectionObserver class toggle otherwise). The hero paper panel slides up 16px on load. Reason: the page is a walk through the shop, and the reveals pace that walk. Distinct from variant 01, which is nearly still. Under reduced motion and with JS off, everything is shown in its final state.

## Fonts

No client fonts are supplied (`client_fonts.fonts: []`), no licensed local files or granted hosted kits. Choose from Google or system fonts and record them in the `font-delivery` note.

## Avoids

Gradient text, side-tab accents, gray text on coloured bands, overused display fonts (Playfair hero, Inter-everywhere), AI pastel palettes, custom cursor, scroll lock, preloader, stock or placeholder imagery, external media URLs.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external media URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.
- req-4: Embed the bg-loop video (data-use-id="bg-loop") as a muted hero background behind the hero section, per kit/video-playback.md.
- req-5: Embed the intro-clip video (data-use-id="intro-clip") as a visitor-started content video with its English captions track in the tour section, per kit/video-playback.md.
- req-6: Embed the silent-tour video (data-use-id="silent-tour") as a silent content clip in the about section, rendered with its declared text alternative, per kit/video-playback.md.

## Industry frame

Local plumbing visitors want to know quickly who you are, where you work, and how to reach a person. Trust comes from licensing and insurance, years on the same streets, named staff, written quotes, guarantees, real reviews, and real photos of the team, van, and finished work. Services must be scannable with an emergency path. For this variant: trust is built through the people and the shop (about and tour before services), while the floating callback pill and the header phone keep contact one tap away from the first screen. Experimental agency or portfolio layouts do not fit.
