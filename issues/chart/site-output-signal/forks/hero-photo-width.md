# Hero photo width (#632)

## Question

Q1. How do full-width satellite hero photos stop rendering soft when the generated source is 1536 px?

### Carries

Signposts 2a, 3a, 4a, 5a, 6a, 7a (forks/signposts.md). Hard limit: no paid calls.

## Findings

Merged map slots/map-merged.md K1, rebuttals slots/map-rebuttal-{B,C,D,E}.md. Head evidence: `dev-render-satellite/scripts/site-dist.ts:822,965` (srcset steps below source, source last), `scripts/render-page.ts:233-234` (`sizes="100vw"` eager), `scripts/photo-generate.ts:46-49` (`gpt-image-2.5-flare-2026-09-08`, `1536x1024`), `scripts/photo-image.ts:44,184-185` (1600 px intake cap), `scripts/site-package-render.ts:387-390` (no renderer width rule on `figure.photo-hero`), `test/site-dist-photos.test.ts:400-411` (`sizes="100vw"` literal pin), `scripts/freeze-renderer.ts` (versioned freeze). Research: WHATWG HTML images section (B, 2026-11-18) — width descriptors cannot add detail; OpenAI image docs list 1024x1024, 1536x1024, 1024x1536 (C, 2026-11-18), custom sizes for the pinned model unconfirmed (D, low confidence). A 1440 CSS px slot at 2x needs 2880 device px (B rebuttal), so no 1536 source is sharp there.

## Taken

A's pick under full autopilot, not operator words: 1a, with round-1 final-check repairs (slots/final-check-{B,C,D,E}.md).

- Scope: `<img>` photos emitted by `photoImg` (hero-image, hero-background, inline; `render-page.ts:225-253`). Section-background photos (`background-image` on `<section>`, `render-page.ts:319-325`) are out and stay a stated cost (D1.1, E F1).
- Each such `<img>` carries inline `max-width: min(100%, <W>px); max-height: <H>px` from its `width`/`height` attributes, so it keeps the existing `img { max-width: 100% }` clamp on narrow screens (B, C) and its box never exceeds the original dimensions on either side under supported CSS, `object-fit: cover` included (D1.2; wording B leaf review).
- `sizes`, emitted only where `srcset` is (as today; small sources carry neither, B,C,D,E leaf review), states the same bound: eager `(min-width: <W>px) <W>px, 100vw`, lazy `auto, (min-width: <W>px) <W>px, 100vw` (C, E F2; B keeps `auto`).
- Ships as a new frozen renderer version through `freeze-renderer.ts`; frozen bundles stay untouched; networks keep their renderer until upgraded.
- Proof: Playwright on a fixture package whose design CSS sets `.photo-hero img { width: 100% }` and `object-fit: cover` with a tall box: at 1920x1000 the box is no larger than the source on either side, at 360x800 the box is no wider than the viewport, and the image position is recorded (D note). Both literal pins (`site-dist-photos.test.ts:405,411`) are rewritten to the property (lock 4a).
- Round 2 (B): the bound is on the box against the original's dimensions. When `srcset` selects a smaller file for a narrow box, `object-fit: cover` on a tall box can still enlarge that file; this is a stated cost, and the Playwright check records the selected file's dimensions (`currentSrc`) beside the box.
- Guarantee holds under package CSS that sets width or height; design CSS with `min-width` or `!important` max-width defeats an inline declaration (B) — stated limit. Also stated: 2x DPR softness on wide slots, narrow-slot over-download.
- Reason: decided by signposts 2a/3a and the operator values simplicity and price: the only option a script can prove, no paid call.
- Rejected: larger generated source (paid probe of an unproven size, still soft at 2x; D's primary, D now takes the bounded fallback, RB1); removing or raising the 1600 cap with larger srcset steps (C,D); design-text constraints and photo-filled design preview (B,C,E) — model-facing design instructions.
- Standing dissent: C (cap removal, preview photos), D (cap removal, C6).
