# Design: hero-photo-width

## Binding decisions, verbatim

### Signposts (issues/chart/site-output-signal/forks/signposts.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Q1 (issues/chart/site-output-signal/forks/hero-photo-width.md, Taken)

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

Leaf split: four independent standalone issues from this chart, no blocked-by. #682 is parked on N8. Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by its own fixture test at the renderer boundary, the cheapest test that catches the failure. Criterion 1 runs Chromium through the Playwright setup the skill already uses. No model or outside stage is under test, so there are no recordings, paid calls or live runs. The literal `sizes` pins at `site-dist-photos.test.ts` are rewritten to the property (signpost 4a). Client repos stay read-only.

## Leaf architecture

Owned: `photoImg` and the `sizes` choice in `scripts/render-page.ts`; `RENDERER_VERSION` in `scripts/render-sites.ts`; the new renderer version under `renderers/` and its `test/fixtures/renderer-expectations/<version>.json`, both produced by `scripts/freeze-renderer.ts`; the `SKILL.md` line naming the version new sites use; `test/site-dist-photos.test.ts` pins (B,C,D,E).

Consumers of the changed state:
- `templates/styles.ts` base rule `img { max-width: 100%; height: auto }`: the inline `min(100%, …)` keeps its narrow-screen clamp (B, C).
- Design package CSS from `design-satellite-homepage`: rules setting `width` or `height` are bounded; `min-width` or `!important` max-width defeat an inline declaration and are a stated limit (B).
- `site-dist.ts` srcset building (`SRCSET_WIDTHS`): unchanged; a narrow box may select a smaller file that `cover` enlarges, a stated cost (B round 2).
- `renderers/<version>/` frozen bundles and the network's pinned renderer version: existing networks keep their version until upgraded.

Open for the plan:
- the version number (`freeze-renderer.ts` halts until `RENDERER_VERSION` is bumped);
- which existing package fixture best carries the full-width and tall-box CSS.

Excluded: section-background photos (`background-image` on `<section>`), larger generated sources, the 1600 px intake cap, design-text constraints, preview photos.
