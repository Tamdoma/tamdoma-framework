# Variant 01 brief: Harbor Ledger

Harborview Plumbing, plumbing contractor in Harrison. One homepage. Calm, plain-spoken, trustworthy, not flashy.

## Structure

Section order (`data-section` ids, page order):

1. `header`: logo left, phone number, a "Request a callback" button always in the header.
2. `hero`: full-bleed `van-exterior` photo with a deep `hero` (primary 500) overlay band on the lower half. Headline and lede from the hero copy. Primary CTA "Request a callback", secondary tap-to-call link.
3. `services`: three plain rows on `canvas`, one per services paragraph, separated by thin `border-subtle` rules. No icon grid.
4. `about`: two-column split. `team-at-work` photo at left in a 3:2 frame, three about paragraphs at right. The two-year guarantee line is set larger as a pull line.
5. `testimonials`: two quotes on `paper`, set as large serif-style quotes with the attribution below. No carousel.
6. `contact`: on `ink`. Phone, callback promise, service window. A short callback form (name, phone, submit). `bathroom-renovation` appears as a narrow image strip above the form as proof of finished work.
7. `footer`: on `ink`, logo, phone, service window.

The page reads top to bottom like a ledger: what we do, who we are, what people say, how to reach us.

Layouts to avoid: icon-card service grids, a split-screen hero, testimonial carousels, a hero form.

## Type

Sober editorial pairing. A humanist serif for headings (for example Source Serif 4 from Google) and a clean sans for body (for example Inter or Source Sans 3 from Google). Modest scale: hero headline about 3.5rem at desktop, h2 about 2rem. Generous line height (1.6 body). Body measure capped near 65ch.

## Colour

Mostly `canvas` with `paper` for testimonials. `hero` overlay in the hero only. `ink` for contact and footer. Accent (`brand.accent`, `onAccent`) only on the callback CTA and links, so the CTA is the single warm spot on each screen. Secondary green is used only for a small "Licensed and insured" tick in the about section.

## Imagery

- `assets/photos/home/van-exterior-4b69f879.webp`: hero background, primary prominence, landscape.
- `assets/photos/home/team-at-work-ad96558a.webp`: about section, 3:2 frame.
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp`: contact section strip as proof of finished work.
- Logo: `assets/logo.svg` in header and footer (`assets/photos/logos/logo-54d079bb.png` is the raster copy).

Photos are shown straight: no duotone, no heavy filters. Square corners with a small radius at most.

## Motion

Quiet. On scroll, each section's heading and first block fade up 12px once, driven by IntersectionObserver with a native `animation-timeline: view()` path where supported. Header gains a soft shadow after the hero scrolls out. Why: the calm tone wants the page to settle in, not perform. Distinct from variant 02, which moves nothing on scroll and only animates the callback card. All content visible with JS off and under reduced motion.

## Fonts

Client fonts: none supplied (`client_fonts.fonts` is empty). No licensed local files or granted hosted kits are available. Choose Google or system fonts and record them in the `font-delivery` note.

## Avoids

- Side-tab accents, gradient text, AI-default purple or teal palettes, gray text on coloured backgrounds.
- Overused fonts as the only voice (for example Inter used for both headings and body with no contrast).
- Stock photography, placeholder images, or external photo URLs.
- Icon-card service grids and carousels.

## Hard requirements

- `req-1`: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external photo URLs).
- `req-2`: Every homepage variant must show the business logo.
- `req-3`: Every homepage variant must keep the request-a-callback CTA visible.

For `req-3`, the header CTA stays visible at every breakpoint, including inside the collapsed mobile header next to the menu button.

## Industry frame

Plumbing visitors are often stressed and on a phone. They decide quickly whether to trust the shop. For this variant that means the phone number and callback CTA appear in the first screen, and real van and crew photos appear before any claims. The written-quote and two-year-guarantee lines are trust signals, so give them visual weight. Service area and hours are easy to find. Experimental agency or portfolio layouts do not fit.
