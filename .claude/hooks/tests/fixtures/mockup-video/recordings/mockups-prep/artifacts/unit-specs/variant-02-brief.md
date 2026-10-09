# Variant 02 brief: dockside-workbook

Harborview Plumbing, a plumbing contractor in Harrison. Homepage only. Calm, competent, trustworthy, not flashy.

## Industry frame

Homeowners arrive with a problem and want quick answers to three questions: can this shop fix it, does it work my area, and how do I reach them. The top of the page names the shop, the main service and the service area, with one clear action. Trust comes from things you can check: license and insurance, years in business, named staff, written quotes, guarantees, real reviews quoted verbatim, and real photos of the team, trucks and work. Stock imagery reads as untrustworthy. Separate the urgent path (call now) from the planned path (request a callback). Accurate hours and response times matter. Fast mobile load matters because most visits come from phones. Agency, portfolio or experimental editorial layouts do not fit.

For this variant: the frame is read people-first. Who the shop is and what neighbours say comes before the service list, because a long-standing family shop sells on trust.

## Structure

Section order (`data-section` values, page order): `header`, `hero`, `about`, `testimonials`, `tour`, `services`, `contact`, `footer`.

- `header`: logo centred on desktop with phone on the left and "Request a callback" button on the right. On mobile, logo left, hamburger right, and a fixed bottom bar with "Call" and "Request a callback".
- `hero`: shorter band (about 70vh) with the bg-loop video behind it, warm ink scrim, headline left-aligned in a contained column, callback CTA directly under the copy.
- `about`: wide team-at-work photo spanning the section top, the three about lines below in a three-column row on desktop (stacks on mobile).
- `testimonials`: one large pull quote and one smaller quote, set on the paper surface, attribution in small caps.
- `tour`: intro-clip video in a framed panel offset to one side, tour paragraph beside it, on the ink surface.
- `services`: two-column block with the services copy on one side and the bathroom-renovation photo as a tall portrait-cropped panel on the other.
- `contact`: canvas surface, large phone number, callback CTA, service window, van-exterior photo as a supporting strip.
- `footer`: ink surface, logo, phone, service window.

Layouts to avoid: ruled list layouts (used by variant 01), bento grids, card carousels, split-screen hero, icon-grid service tiles.

## Type

A friendly serif for headings from Google Fonts (for example "Source Serif 4" or "Literata") paired with a clean sans for body (for example "Source Sans 3"). Hero headline around 3.25rem on desktop, 2.25rem on mobile, sentence case. Pull quote at 1.75rem serif italic. Body 1.0625rem, line length 60-70ch.

## Colour

Paper surface carries testimonials and gives the page warmth. Ink surface carries the tour and footer. Canvas for about, services and contact. Hero surface (brand blue) used only as the hero scrim tint over the video. Accent fill for the callback CTA everywhere, so it stays the single loudest element. Secondary green for small trust markers in about. Borders from `border.subtle` only, kept light.

## Imagery

Real staged photos only, from `assets/photos/…`:

- `assets/photos/home/team-at-work-ad96558a.webp`: about section, primary and dominant, wide crop.
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp`: services, tall panel as proof of work.
- `assets/photos/home/van-exterior-4b69f879.webp`: contact strip, supporting.
- Logo: `assets/logo.svg` in header and footer (`assets/photos/logos/logo-54d079bb.png` is the staged raster logo, usable where a raster is better).

Photos get soft corners (radius 12-16px) and a thin paper-coloured frame on the tour panel. No filters. Proper `alt` text describing the actual scene.

## Video

Follow `kit/video-playback.md` exactly. Values come from `assets/provenance.json` `video_groups[]`.

- Hero background: `<video data-video-role="background" data-use-id="bg-loop" muted playsinline loop preload="none" poster="assets/videos/hero/bg-loop-0e4eb514.webp" data-src="assets/videos/hero/bg-loop-0e4eb514.mp4">`. No `src`, no `autoplay`. Inline script binds `data-src` only when IntersectionObserver sees it and reduced motion is off. A visitor pause is never auto-resumed. If `play()` rejects, add `controls`.
- Tour content video: `<video data-video-role="content" data-use-id="intro-clip" controls preload="metadata" poster="assets/videos/tour/intro-clip-fd29610d.webp" src="assets/videos/tour/intro-clip-fd29610d.mp4">` with `<track kind="captions" src="assets/videos/tour/intro-clip-fd29610d-en.vtt" srclang="en" label="English">`. No autoplay, not muted.

## Motion

What moves: the hero background video, plus a slow scale-in (1.04 to 1.0, 600ms) on the about photo and the services photo as they enter view. Why: it gives the real photos a quiet sense of arrival without drawing attention to the effect. Driver: native CSS scroll-driven animation (`animation-timeline: view()`) where `CSS.supports` reports it, with an IntersectionObserver class toggle otherwise. Distinct from variant 01: motion is on images, not on text rows. Under reduced motion or JS off everything is visible and static.

## Fonts

Client fonts: none supplied (`client_fonts.fonts` is empty). No licensed local files or granted hosted kits are available. Choose from Google Fonts or system fonts, and declare each family in the `font-delivery` note.

## Avoids

- Gradient text, side-tab accent borders, gray text on coloured backgrounds, overused display fonts (Playfair Display, Inter-only), AI-style purple/teal palettes.
- Stock or placeholder imagery, external media URLs.
- Custom cursor, scroll lock, preloader.
- Invented stats, badges or review counts not in the content.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external media URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.
- req-4: Every homepage variant must embed the bg-loop video (data-use-id="bg-loop") per kit/video-playback.md as a muted hero background behind the hero section.
- req-5: Every homepage variant must embed the intro-clip video (data-use-id="intro-clip") per kit/video-playback.md as a visitor-started content video with its English captions track in the tour section.
