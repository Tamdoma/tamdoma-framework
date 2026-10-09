# Variant 01 — Dock Ledger

Harborview Plumbing as a quiet, well-kept shop ledger: an editorial homepage that reads like a neighbour explaining who they are before asking for anything. Calm, competent, plainly local. Business type: plumbing contractor.

## Structure

Section order (page order, each a `data-section`): `header`, `hero`, `about`, `services`, `tour`, `testimonials`, `contact`, `footer`.

The story leads: after the hero, the about section (who the shop is, the silent shop-floor clip) comes before the service list, then the narrated tour, then customer words, then contact. The page is a single tall column with a narrow reading measure and an offset image rail on wide screens (text column left, media column right at 1024px+, stacked at 375px and 768px).

The request-a-callback CTA lives in a sticky header button on every breakpoint plus the full contact section at the end, with the phone number `(555) 014-7788` as a `tel:` link beside it. Header shows the logo at left.

Layouts to avoid: the full-bleed centred-hero-then-three-card-grid template, alternating zig-zag image/text rows repeated down the page, agency/portfolio experimental layouts (horizontal scroll, overlapping collage, oversized marquee type), and a dark-mode-everything look.

## Type

Editorial hierarchy. One humanist serif for headings at a restrained display size (hero line around clamp(2.25rem, 5vw, 3.75rem), never shouting), a clean sans for body at 1.0625–1.125rem with a 60–68ch measure and generous 1.6 line height. Small-caps or tracked uppercase sans for section labels ("The shop", "Services", "The tour"). Testimonials set in the serif italic at a larger size as pull quotes.

## Colour

Light, mostly `bg-surface-canvas` with the warm `bg-surface-paper` for the about and testimonials bands so the page reads as alternating canvas/paper bands. Brand primary (`#1E5B8E` scale) for headings accents, rules, and the logo context; accent `brand.accent` (`#985304` on light) for links and the callback button fill uses accent 700 with `onAccent` white text. `bg-surface-hero` appears only as the hero overlay tint over the background video. `bg-surface-ink` is used once, for the footer. Secondary green is reserved for the "two-year guarantee" and "licensed and insured" trust marks. Every surface binds its `surface_foreground` roles.

## Imagery

Real staged photos only, referenced by their `assets/…` delivered paths:

- `assets/videos/hero/bg-loop-0e4eb514.webp` is the hero poster; the hero has the background video (see hard requirements).
- `assets/photos/home/team-at-work-ad96558a.webp` — primary image in the about section rail beside the shop story, framed with a thin brand-primary rule, portrait-leaning crop.
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp` — proof image in the services section next to the remodels line, captioned as finished work.
- `assets/photos/home/van-exterior-4b69f879.webp` — small framed image in the contact section ("the van that comes to you").
- Logo: `assets/logo.svg` in the header and footer (`assets/photos/logos/logo-54d079bb.png` is the staged raster copy if a raster is needed).

Photos sit in plain rectangular frames with small radius, no filters, no duotone. Never placeholders, stock, or external URLs.

## Motion

What moves: the hero background loop (driven by the contract controller), and a gentle fade-and-rise of each section's text block as it enters the viewport. Why: the shop is calm; motion should only signal "this is a living place" (the van loop) and give reading rhythm. Driver: native CSS scroll-driven animation (`animation-timeline: view()`) when `CSS.supports` reports it, otherwise a small IntersectionObserver adding a class. Content is visible by default and only hidden after JS adds a `js-motion` class to `<html>`; under `prefers-reduced-motion: reduce` there is no reveal animation at all. Distinct from variant 02: slow, vertical, editorial, no hover theatrics and no counters.

## Fonts

No client fonts are supplied (`primitive.typography.client_fonts.fonts` is empty) and no licensed local or hosted-kit fonts are staged. The variant chooses its own fonts from Google Fonts or system stacks, e.g. a humanist serif (Source Serif 4 or Newsreader) for headings and a neutral sans (Public Sans or IBM Plex Sans) for body. Declare every family used in the `<script type="application/json" id="font-delivery">` note.

## Avoids

- Side-tab accent bars on cards, gradient text, generic AI purple/teal palettes, overused fonts (Inter, Poppins, Montserrat as the display face), grey text on coloured backgrounds.
- Fake urgency (countdowns, flashing "emergency" banners) — the brand is calm.
- Icon-grid service cards with identical stock icons.
- Custom cursors, scroll lock, preloaders.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external media URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.
- req-4: Every homepage variant must embed the bg-loop video (data-use-id="bg-loop") as a muted hero background behind the hero section, wired with the kit/video-playback.md verbatim background controller (user pause persists across scroll re-entry; a denied play() reveals native controls and the always-visible data-video-toggle button). Emit the contract's controller script verbatim per page; adapt only the toggle markup/styling; the toggle keeps data-video-toggle bound to the use_id. Staged values: `data-src="assets/videos/hero/bg-loop-0e4eb514.mp4"`, `poster="assets/videos/hero/bg-loop-0e4eb514.webp"`, `muted playsinline loop preload="none"`, no `src`, no `autoplay`.
- req-5: Every homepage variant must embed the intro-clip video (data-use-id="intro-clip") as a visitor-started content video with its English captions track in the tour section. Staged values: `src="assets/videos/tour/intro-clip-f91f0815.mp4"`, `poster="assets/videos/tour/intro-clip-f91f0815.webp"`, `controls preload="metadata"`, `<track kind="captions" src="assets/videos/tour/intro-clip-f91f0815-en.vtt" srclang="en" label="English">`, never `autoplay`, never `muted`.
- req-6: Every homepage variant must embed the silent-tour video (data-use-id="silent-tour") as a silent content clip in the about section, rendered with its declared text alternative. Staged values: `src="assets/videos/tour/silent-tour-b0417c1c.mp4"`, `poster="assets/videos/tour/silent-tour-b0417c1c.webp"`, `controls preload="metadata"`, no caption track (none staged); render inline beside it: "A silent sweep of the shop floor: parts wall, tool benches, and the service bay at rest."

## Industry frame

Plumbing visitors often arrive with a problem and want to know in seconds who you are, where you work, and how to reach you. For this variant: the hero names the service and Harrison, the phone and callback button are in the sticky header at every width, and trust signals (40 years, licensed and insured, written quotes, two-year guarantee, named plumbers, real customer quotes, service hours and area) are given their own quiet typographic treatment rather than badges. Services and contact stay one tap away in navigation. Mobile-first and fast: no heavy libraries.
