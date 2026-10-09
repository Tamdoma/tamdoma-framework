# Variant 01 brief: Dock Ledger

Harborview Plumbing, plumbing contractor, Harrison. Calm, competent, trustworthy, not flashy. This variant reads the shop as a dependable dockside ledger: everything squared, written down, accounted for.

## Structure

Section order (page order): `header`, `hero`, `contact`, `about`, `tour`, `services`, `testimonials`, `footer`.

- `header`: logo left, tap-to-call number and the request-a-callback button right. Header is sticky on scroll so the callback CTA stays visible on every scroll position. Mobile: hamburger menu plus a persistent callback button.
- `hero`: full-bleed band, bg-loop video behind the hero copy under a dark primary overlay. Copy sits left in a narrow column.
- `contact`: directly under the hero, a slim horizontal "callback strip" on `bg-surface-paper`: phone, service window, and a short callback form (name, phone). Contact moves to second position because urgent visitors decide in the first screen.
- `about`: two columns. Left: the three-generation story and guarantee lines. Right: silent-tour video with its written description directly under it.
- `tour`: centered single content video (intro-clip) with captions, framed in a ruled ledger box on `bg-surface-canvas`.
- `services`: three ruled rows (repairs, remodels, emergency) in a table-like list with thin `border-default` rules between rows. Use the bathroom-renovation photo beside the remodel row.
- `testimonials`: two quotes set as ledger entries on `bg-surface-paper`.
- `footer`: `bg-surface-ink`, logo, phone, service window, callback button repeated.

Layouts to avoid: card grids of three identical icon cards, centered hero with stacked CTA pairs, asymmetric agency-style overlapping blocks, split-screen hero.

## Type

Single serif-free system: one sturdy grotesque for headings and body, set with tight tracking on headings and a modest scale (roughly 1.25 ratio). Hierarchy comes from weight and rules, not size jumps. Numbers (phone, hours, years) set in tabular figures.

## Colour

Mostly `bg-surface-canvas` with `bg-surface-paper` bands for the contact strip and testimonials. Primary 500-800 for the hero overlay and headings accents. Accent (`brand.accent` 700 on light, `accentOnDark` on dark) used only for the callback CTA and links, so the CTA is the single warm spot on every screen. Secondary green used only for the guarantee/licensed marks. Footer on `bg-surface-ink`.

## Imagery

Real staged photos only, square-cornered with a thin rule border, no rounded blobs or tilts.

- `assets/photos/home/van-exterior-4b69f879.webp`: contact strip, small inset beside the service window (the van is the local proof).
- `assets/photos/home/team-at-work-ad96558a.webp`: about section, above the silent-tour video or beside the story on desktop. Primary placement.
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp`: services, beside the remodels row.
- Logo: `assets/logo.svg` in header and footer (`assets/photos/logos/logo-54d079bb.png` is the staged raster fallback, use one logo consistently).

## Motion

What moves: the hero bg-loop video, and the services rows draw their dividing rules in from left as they enter the viewport. Why: the rules reinforce the "written down, accounted for" idea. Driver: IntersectionObserver (native path where `animation-timeline: view()` is supported, IO fallback otherwise). Distinct from variant 02: motion is linear and structural (rules drawing), never fades of whole blocks. Under `prefers-reduced-motion: reduce` rules render fully drawn and the bg-loop never binds its source. Content is visible with JS off.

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
- Three identical icon cards for services.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external media URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.
- req-4: Every homepage variant must embed the bg-loop video (data-use-id="bg-loop") as a muted hero background behind the hero section, wired with the contract's verbatim background controller (user pause persists across scroll re-entry; a denied play() reveals controls and the hidden data-video-toggle button), per kit/video-playback.md.
- req-5: Every homepage variant must embed the intro-clip video (data-use-id="intro-clip") as a visitor-started content video with its English captions track in the tour section, per kit/video-playback.md.
- req-6: Every homepage variant must embed the silent-tour video (data-use-id="silent-tour") as a silent content clip in the about section, rendered with its declared text alternative, per kit/video-playback.md.

## Industry frame

Plumbing visitors are often urgent and on a phone. They need, in the first screen: what the shop does, where it works, and how to reach a person (tap-to-call plus a short callback form). Trust comes from real photos of the crew, van, and finished work, plus licensing, written quotes, guarantees, and named reviews, placed near the CTA. Pricing honesty matters. Agency or portfolio-style experimental layouts do not fit. This variant applies the frame by putting the callback strip second and keeping the CTA in a sticky header.
