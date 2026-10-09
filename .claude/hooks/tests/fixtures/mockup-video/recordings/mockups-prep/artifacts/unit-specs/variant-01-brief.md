# Variant 01 — Dockside Ledger

Harborview Plumbing (plumbing contractor, Harrison). A calm, orderly homepage that reads like a well-kept job ledger: facts first, then proof, then story. Trustworthy, not flashy.

## Structure

Section order (page order, `data-section` ids): `header`, `hero`, `contact`, `services`, `tour`, `about`, `testimonials`, `footer`.

- `header`: logo left, phone number and a "Request a callback" button right. The header stays sticky so the callback CTA is always on screen.
- `hero`: full-bleed band with the bg-loop video behind the headline copy. A dark ink scrim keeps text readable. Hero copy left-aligned in a narrow column.
- `contact`: right after the hero, a slim callback strip: phone, the callback promise, the service window, and a short callback form (name, phone). Conversion before scrolling.
- `services`: three plain rows (repairs, remodels, emergency), each a two-column row with a thin rule between rows. No icon-card grid.
- `tour`: the intro-clip video large and centred on a canvas band, its paragraph beneath.
- `about`: split row. Silent-tour video on one side with its text alternative printed as a caption directly below it, the about copy on the other side, plus the team-at-work photo.
- `testimonials`: two quotes set as large pull quotes on a paper band, bathroom-renovation photo as proof image beside them.
- `footer`: logo, phone, service window, repeated callback link.

Layouts to avoid: centred hero with two stacked buttons over a stock gradient, three-card icon grid for services, carousel testimonials, agency-style asymmetric experimental grids.

## Type

One sober sans for everything (for example Google "Public Sans" or "IBM Plex Sans"), weights 400/600/700. Moderate scale: hero headline around 3rem desktop / 2.25rem mobile, section heads around 1.75rem. Tabular figures for the phone number and hours. Line length 60–70ch.

## Colour

Canvas (`bg-surface-canvas`) as the page base. Hero on ink (`bg-surface-ink`) scrim over video. Contact strip on hero blue (`bg-surface-hero`). Testimonials on paper (`bg-surface-paper`). Accent orange (brand.accent.700 `#985304` on light, `accentOnDark` on dark) only for the callback button and links. Secondary green used sparingly for the "guaranteed two years" and licence marks. Semantic colors only for form validation states.

## Imagery

Real staged photos only, referenced by their `assets/…` delivered paths:
- `assets/photos/home/van-exterior-4b69f879.webp`: header/hero fallback and poster context (README: hero and header backgrounds).
- `assets/photos/home/team-at-work-ad96558a.webp`: about section (README: about and trust).
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp`: proof image next to testimonials (README: gallery and proof).
Square-cornered images with a 1px subtle border. No duotone, no filters.

Videos (from `assets/provenance.json` `video_groups[]`, markup per `kit/video-playback.md`):
- `bg-loop` background in `hero`: `data-src="assets/videos/hero/bg-loop-0e4eb514.mp4"`, `poster="assets/videos/hero/bg-loop-0e4eb514.webp"`, `muted playsinline loop preload="none"`, no eager `src`, no `autoplay`.
- `intro-clip` content in `tour`: `src="assets/videos/tour/intro-clip-fd29610d.mp4"`, `poster="assets/videos/tour/intro-clip-fd29610d.webp"`, `controls preload="metadata"`, `<track kind="captions" src="assets/videos/tour/intro-clip-fd29610d-en.vtt" srclang="en" label="English">`.
- `silent-tour` content in `about`: `src="assets/videos/tour/silent-tour-c63003d4.mp4"`, `poster="assets/videos/tour/silent-tour-c63003d4.webp"`, `controls preload="metadata"`, text alternative rendered visibly beside it: "A silent sweep of the shop floor: parts wall, tool benches, and the service bay at rest."

## Motion

Almost still. Only the hero background video moves on its own (started by IntersectionObserver, never under reduced motion). Section content fades in with a short 200ms opacity step via a native CSS `animation-timeline: view()` check with an IntersectionObserver fallback. Reason: a ledger is calm; motion stays out of the way. Distinct from variant 02, which uses a scroll-linked photo reveal. All content visible with JS off and under reduced motion.

## Fonts

No client fonts are supplied (`client_fonts.fonts: []`), no licensed local files or granted hosted kits. Choose from Google or system fonts and record them in the `font-delivery` note.

## Avoids

Gradient text, side-tab accents, gray text on coloured bands, overused display fonts (Inter-everywhere, Playfair hero), AI pastel palettes, custom cursor, scroll lock, preloader, stock or placeholder imagery, external media URLs.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external media URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.
- req-4: Embed the bg-loop video (data-use-id="bg-loop") as a muted hero background behind the hero section, per kit/video-playback.md.
- req-5: Embed the intro-clip video (data-use-id="intro-clip") as a visitor-started content video with its English captions track in the tour section, per kit/video-playback.md.
- req-6: Embed the silent-tour video (data-use-id="silent-tour") as a silent content clip in the about section, rendered with its declared text alternative, per kit/video-playback.md.

## Industry frame

Local plumbing visitors arrive with a problem and often some urgency. They want, within the first screen: who you are, where you work, and how to reach a person (phone plus callback). Trust comes from licensing and insurance, years on the same streets, named staff, written quotes, guarantees, real reviews, and real photos of the team, van, and finished work. Services must be scannable so visitors match their problem fast, with an emergency path. For this variant: phone and callback lead, the contact strip sits directly under the hero, and trust facts (licensed, insured, two-year guarantee) sit in the first screen. Experimental agency or portfolio layouts do not fit.
