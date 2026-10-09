# Variant 02 brief: Harbor Logbook

Harborview Plumbing, plumbing contractor, Harrison. Calm, competent, trustworthy, not flashy. This variant reads the shop as a neighbourhood fixture with forty years of history: warm paper surfaces, editorial pacing, proof before story.

## Structure

Section order (page order): `header`, `hero`, `services`, `testimonials`, `tour`, `about`, `contact`, `footer`.

- `header`: transparent over the hero, logo centered on desktop with the phone left and the request-a-callback button right. Mobile: logo left, hamburger right.
- `hero`: tall band with the bg-loop video behind it, copy anchored bottom-left over a gradient-free solid ink scrim panel. A floating callback button pinned bottom-right of the viewport on all screen sizes keeps the CTA visible after the header scrolls away.
- `services`: what we do first, as three short text columns separated by vertical rules on `bg-surface-canvas`, with the bathroom-renovation photo spanning above them as a wide strip.
- `testimonials`: one large pull quote and one smaller quote, staggered, on `bg-surface-paper`.
- `tour`: wide intro-clip video on `bg-surface-ink`, captions visible, the tour description set as a lead-in above it.
- `about`: on `bg-surface-paper`. Silent-tour video left with its text alternative under it, story and guarantee lines right, team-at-work photo below the story.
- `contact`: full-width `bg-surface-hero` band: phone set very large, service window, callback form.
- `footer`: `bg-surface-ink`, logo, phone, callback link.

Layouts to avoid: sticky header plus callback strip pattern (variant 01), ruled ledger table rows, three-card icon grid, split-screen hero, overlapping agency collage.

## Type

A humanist serif for headings paired with a plain sans body. Larger scale contrast than variant 01 (roughly 1.333 ratio): display-size hero headline, generous leading on body. Pull quote in the serif italic. Phone number in the sans at display size in the contact band.

## Colour

Warm-led: `bg-surface-paper` carries most mid-page bands, `bg-surface-canvas` for services, `bg-surface-ink` for tour and footer, `bg-surface-hero` (primary 500) for the closing contact band. Accent is the CTA colour on light and `accentOnDark` for links on dark. Secondary green marks the two-year guarantee and licensing. No gradients.

## Imagery

Real staged photos only, soft 4-8px radius, no filters beyond a slight warm overlay on the services strip.

- `assets/photos/home/bathroom-renovation-8f9a74e1.webp`: services, wide strip. Primary placement.
- `assets/photos/home/team-at-work-ad96558a.webp`: about, under the story.
- `assets/photos/home/van-exterior-4b69f879.webp`: contact band, beside the phone number.
- Logo: `assets/logo.svg` in header and footer (`assets/photos/logos/logo-54d079bb.png` is the staged raster fallback, use one logo consistently).

## Motion

What moves: the hero bg-loop video, and testimonial quotes slide up 12px with an opacity ease as they enter. Why: the quotes are the proof, and a gentle arrival draws the eye to them. Driver: CSS scroll-driven animation (`animation-timeline: view()`) where supported, IntersectionObserver class toggle otherwise. Distinct from variant 01: motion is soft and editorial on quotes, no rule drawing. The floating callback button never animates. Under `prefers-reduced-motion: reduce` quotes render in place and the bg-loop never binds its source. Content is visible with JS off (hidden state applied only after JS adds a class).

## Videos (per kit/video-playback.md)

Read every value from `assets/provenance.json` `video_groups[]`.

- `bg-loop` (role background) in `hero`: `data-video-role="background" data-use-id="bg-loop"`, `muted playsinline loop preload="none"`, `poster="assets/videos/hero/bg-loop-0e4eb514.webp"`, `data-src="assets/videos/hero/bg-loop-0e4eb514.mp4"`, no `src`, no `autoplay`. Emit the hidden `<button type="button" data-video-toggle="bg-loop" hidden>` inside the hero and the contract's background controller script verbatim.
- `intro-clip` (role content) in `tour`: `controls preload="metadata"`, `poster="assets/videos/tour/intro-clip-f91f0815.webp"`, `src="assets/videos/tour/intro-clip-f91f0815.mp4"`, one `<track kind="captions" src="assets/videos/tour/intro-clip-f91f0815-en.vtt" srclang="en" label="English">`. No autoplay, not muted.
- `silent-tour` (role content) in `about`: `controls preload="metadata"`, `poster="assets/videos/tour/silent-tour-b0417c1c.webp"`, `src="assets/videos/tour/silent-tour-b0417c1c.mp4"`, no tracks. Render its text alternative inline beside it verbatim: "A silent sweep of the shop floor: parts wall, tool benches, and the service bay at rest."

## Content

Copy comes verbatim from `homepage.md`. Every source paragraph renders, including the lines that describe the videos (hero, tour, about): use them as visible video captions or labels, not hidden text. `about.md` is the about page source and is not part of this homepage variant.

## Fonts

`primitive.typography.client_fonts.fonts` is empty and no font roles are set, so no client families are fixed. No licensed local files or granted hosted kits are available. Choose from Google Fonts or system stacks and declare every family in the `#font-delivery` note.

## Avoids

- Side-tab accents, gradient text, generic AI purple/teal palettes, overused fonts (Inter, Poppins as display), gray text on coloured backgrounds.
- Stock or placeholder imagery, external media URLs.
- Custom cursor, scroll lock, preloader.
- Repeating variant 01's sticky header plus callback strip and ruled-row services.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external media URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.
- req-4: Every homepage variant must embed the bg-loop video (data-use-id="bg-loop") as a muted hero background behind the hero section, wired with the contract's verbatim background controller (user pause persists across scroll re-entry; a denied play() reveals controls and the hidden data-video-toggle button), per kit/video-playback.md.
- req-5: Every homepage variant must embed the intro-clip video (data-use-id="intro-clip") as a visitor-started content video with its English captions track in the tour section, per kit/video-playback.md.
- req-6: Every homepage variant must embed the silent-tour video (data-use-id="silent-tour") as a silent content clip in the about section, rendered with its declared text alternative, per kit/video-playback.md.

## Industry frame

Plumbing visitors are often urgent and on a phone. They need, in the first screen: what the shop does, where it works, and how to reach a person (tap-to-call plus a short callback form). Trust comes from real photos of the crew, van, and finished work, plus licensing, written quotes, guarantees, and named reviews, placed near the CTA. Pricing honesty matters. Agency or portfolio-style experimental layouts do not fit. This variant applies the frame by leading with services and reviews right after the hero and keeping the callback CTA visible through a floating button.
