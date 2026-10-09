# Variant 01 brief: harbor-ledger

Harborview Plumbing, a plumbing contractor in Harrison. Homepage only. Calm, competent, trustworthy, not flashy.

## Industry frame

Homeowners arrive with a problem and want quick answers to three questions: can this shop fix it, does it work my area, and how do I reach them. The top of the page names the shop, the main service and the service area, with one clear action. Trust comes from things you can check: license and insurance, years in business, named staff, written quotes, guarantees, real reviews quoted verbatim, and real photos of the team, trucks and work. Stock imagery reads as untrustworthy. Separate the urgent path (call now) from the planned path (request a callback). Accurate hours and response times matter. Fast mobile load matters because most visits come from phones. Agency, portfolio or experimental editorial layouts do not fit.

For this variant: the frame is read as an orderly service ledger. Services come right after the hero because visitors arrive problem-first.

## Structure

Section order (`data-section` values, page order): `header`, `hero`, `services`, `tour`, `about`, `testimonials`, `contact`, `footer`.

- `header`: logo left, phone number and a "Request a callback" button right. Sticky on scroll, compact.
- `hero`: full-bleed band with the bg-loop video behind it, a dark scrim for contrast, headline and the two hero lines from content, primary "Request a callback" CTA plus a secondary call link.
- `services`: three plain rows, one per service paragraph, laid out as a ruled list (top borders, generous left column for the label). The bathroom-renovation photo sits beside the remodel row.
- `tour`: the intro-clip video, large and centred, with the tour paragraph as a caption-style lead above it.
- `about`: two columns, team-at-work photo on one side, the three about lines on the other with small trust markers (licensed and insured, named plumbers, two-year guarantee) derived only from the copy.
- `testimonials`: two quotes side by side on the paper surface.
- `contact`: phone, callback CTA and service window on the hero (brand blue) surface.
- `footer`: logo, phone, service window.

Layouts to avoid: bento grids, centred-everything stacks, card carousels, split-screen hero, alternating zig-zag image/text for every section.

## Type

Two families from Google Fonts: a sturdy grotesque for headings (for example "Public Sans" or "Work Sans") and the same or a humanist sans for body. Modest scale: hero headline around 3rem on desktop, 2.25rem on mobile. Section labels as small uppercase eyebrows with letter spacing. Body 1.0625rem, line length 60-70ch. Tabular figures for phone numbers and hours.

## Colour

Canvas (`bg-surface-canvas`) for most sections. Brand primary (hero surface) only for the contact band. Ink surface under the hero scrim and in the footer. Paper surface for testimonials. Accent (`brand.accent`, accent 500/600 fills with `onAccent` text) is reserved for the callback CTA so it is the single loudest element on every screen. Secondary green used only for small trust check marks. Borders from `border.default` and `border.subtle` for the ledger rules.

## Imagery

Real staged photos only, from `assets/photos/…`:

- `assets/photos/home/van-exterior-4b69f879.webp`: hero fallback layer under the video poster area on narrow screens, or in the header band of contact. README says hero and header backgrounds.
- `assets/photos/home/team-at-work-ad96558a.webp`: about section, primary placement.
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp`: services, beside remodel row, as proof.
- Logo: `assets/logo.svg` in header and footer (`assets/photos/logos/logo-54d079bb.png` is the staged raster logo, usable where a raster is better).

Photos get square-ish corners (radius 4-6px), no filters, no duotone. Proper `alt` text describing the actual scene.

## Video

Follow `kit/video-playback.md` exactly. Values come from `assets/provenance.json` `video_groups[]`.

- Hero background: `<video data-video-role="background" data-use-id="bg-loop" muted playsinline loop preload="none" poster="assets/videos/hero/bg-loop-0e4eb514.webp" data-src="assets/videos/hero/bg-loop-0e4eb514.mp4">`. No `src`, no `autoplay`. Inline script binds `data-src` only when IntersectionObserver sees it and reduced motion is off. A visitor pause is never auto-resumed. If `play()` rejects, add `controls`.
- Tour content video: `<video data-video-role="content" data-use-id="intro-clip" controls preload="metadata" poster="assets/videos/tour/intro-clip-fd29610d.webp" src="assets/videos/tour/intro-clip-fd29610d.mp4">` with `<track kind="captions" src="assets/videos/tour/intro-clip-fd29610d-en.vtt" srclang="en" label="English">`. No autoplay, not muted.

## Motion

What moves: the hero background video, plus a single short fade-and-rise (12px, 300ms) on each services row as it enters view. Why: the video carries the "crew on the street" story, the row reveal gives the ledger a sense of order. Driver: IntersectionObserver with CSS transitions, no animation library. Distinct from variant 02: motion is list-based and sequential, never on images. Under reduced motion or JS off everything is visible and static.

## Fonts

Client fonts: none supplied (`client_fonts.fonts` is empty). No licensed local files or granted hosted kits are available. Choose from Google Fonts or system fonts, and declare each family in the `font-delivery` note.

## Avoids

- Gradient text, side-tab accent borders, gray text on coloured backgrounds, overused display fonts (Inter-only, Poppins), AI-style purple/teal palettes.
- Stock or placeholder imagery, external media URLs.
- Custom cursor, scroll lock, preloader.
- Invented stats, badges or review counts not in the content.

## Hard requirements

- req-1: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external media URLs).
- req-2: Every homepage variant must show the business logo.
- req-3: Every homepage variant must keep the request-a-callback CTA visible.
- req-4: Every homepage variant must embed the bg-loop video (data-use-id="bg-loop") per kit/video-playback.md as a muted hero background behind the hero section.
- req-5: Every homepage variant must embed the intro-clip video (data-use-id="intro-clip") per kit/video-playback.md as a visitor-started content video with its English captions track in the tour section.
