# Variant 02 brief: Dock Street Workbook

Harborview Plumbing, plumbing contractor in Harrison. One homepage. Calm, practical, trustworthy, not flashy.

## Structure

Section order (`data-section` ids, page order):

1. `header`: compact bar on `hero` (primary 500). Logo, phone number, and a "Request a callback" button.
2. `hero`: split layout on `canvas`. Left: headline, lede, and a callback card (name, phone, submit) with the "we ring you within one business hour" line. Right: `team-at-work` photo in a tall frame.
3. `testimonials`: placed straight under the hero as proof. Two quotes side by side on `paper`, each with the attribution in bold.
4. `about`: a full-width `bathroom-renovation` photo band with the three about paragraphs in a solid `canvas` panel overlapping its lower edge.
5. `services`: a numbered list (01, 02, 03) on `canvas`, one item per services paragraph. The emergency line gets a small accent "24/7" tag.
6. `contact`: on `hero`. `van-exterior` photo at right. Phone, callback promise, and service window at left, with a repeated callback button.
7. `footer`: on `ink`, logo, phone, service window.

Proof comes early: who calls back, what neighbours say, the finished work, then the services.

Layouts to avoid: full-bleed photo hero with overlaid text, a ledger of ruled rows, testimonial carousels, icon-card grids.

## Type

Workmanlike sans hierarchy. A sturdy grotesque for headings (for example Archivo or Public Sans from Google) at heavier weight, and a readable sans for body (for example Public Sans or system UI). Slightly bigger scale than a quiet site: hero headline about 4rem at desktop, h2 about 2.25rem. Numbers in the services list set in tabular figures.

## Colour

Primary blue leads: `hero` on the header and contact section. `canvas` for the body, with `paper` for testimonials. Accent only on the callback buttons and the "24/7" tag. Secondary green for success states in the callback form. `ink` only for the footer.

## Imagery

- `assets/photos/home/team-at-work-ad96558a.webp`: hero, primary prominence, cropped to a tall frame (keep faces in frame).
- `assets/photos/home/bathroom-renovation-8f9a74e1.webp`: about band, full width.
- `assets/photos/home/van-exterior-4b69f879.webp`: contact section.
- Logo: `assets/logo.svg` in header and footer (`assets/photos/logos/logo-54d079bb.png` is the raster copy).

Photos have a medium corner radius and a thin `border-default` outline. No filters.

## Motion

Only the callback moves. On load, the hero callback card slides in 16px and the submit button gets a single gentle pulse of its ring after 2 seconds. On focus, form fields show a clear accent ring transition. Driven by CSS keyframes, no JS engine. Why: the one action that matters is the callback, so motion points there and nowhere else. Distinct from variant 01, which reveals sections on scroll. All content visible with JS off and under reduced motion.

## Fonts

Client fonts: none supplied (`client_fonts.fonts` is empty). No licensed local files or granted hosted kits are available. Choose Google or system fonts and record them in the `font-delivery` note.

## Avoids

- Side-tab accents, gradient text, AI-default purple or teal palettes, gray text on coloured backgrounds.
- Overused fonts as the only voice.
- Stock photography, placeholder images, or external photo URLs.
- Full-bleed overlay heroes and carousels.

## Hard requirements

- `req-1`: Every homepage variant must use the real staged project photos from the media pool (never placeholders, stock imagery, or external photo URLs).
- `req-2`: Every homepage variant must show the business logo.
- `req-3`: Every homepage variant must keep the request-a-callback CTA visible.

For `req-3`, the header callback button stays visible at every breakpoint. On mobile, add a fixed bottom callback bar that does not cover content (pad the page bottom to match).

## Industry frame

Plumbing visitors are often stressed and on a phone. They decide quickly whether to trust the shop. For this variant that means the callback form sits in the first screen, and real reviews follow right away. Real crew and job photos replace stock. The written-quote and guarantee lines are trust signals. Service area and hours are easy to find. Experimental agency or portfolio layouts do not fit.
