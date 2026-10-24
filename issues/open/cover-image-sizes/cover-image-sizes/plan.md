# Plan: cover-image-sizes

Synthesis direct from brief + design (`debate: no`); both binding decisions adopted verbatim.

## Decisions

- **D1 — Rule home.** One `sizes` rule lives in `libraries/performance-checklist.md` under section "OptimizedImage Component (Recommended)" (design Q1a). Rule text: for an `object-fit: cover` image, `sizes` is the painted CSS width per breakpoint, `max(box width, box height x image width / image height)`, taken from the real layout constraint (not a copied `min-height`) and the active source's aspect; never multiplied by device pixel ratio; contained images keep box-width `sizes`; `sizes` above 1920 is a no-op because the intake optimizer resizes every source to max 1920px (`_shared/scripts/photo-intake-optimizer.ts` `resize({ width: 1920, withoutEnlargement: true })`) — the rule says so. Add one worked tall-cell example reusing the cell's own height expression, e.g. a 3:2 photo in a cell `335px` wide and `clamp(680px, 52vw, 900px)` tall: `sizes="(max-width: 768px) 100vw, max(335px, calc(clamp(680px, 52vw, 900px) * 1.5))"`.
- **D2 — Pointers, no copies.** The "Quick Wins Checklist / Images" `sizes` item and the `sizes` usage note in `kit/pattern-optimized-image-template.astro` (usage note 6) point to "OptimizedImage Component (Recommended)" by name and carry no rule of their own. Template note 1's factual sentence "pair it with an accurate sizes prop" stays; it states no rule.
- **D3 — `localWidths` adds the source width.** `kit/pattern-optimized-image-template.astro` computes `localWidths` as `[400, 800, 1200, imageWidth, imageWidth * 2]` filtered to `<= src.width`. Append the source's own width `(src as ImageMetadata).width` to that list before the existing filter/dedupe/sort. `imageWidth`/`imageHeight` still drive emitted `width`/`height` and `src`; remote path untouched.
- **D4 — Fixture answers (Open for the plan).**
  - The fixture's only local usage is `width={800}` against a 1600px source — exactly half, not below — so it never exercises the gap. Added a second local usage `CoverLocal` (`width={640} height={360} sizes="50vw"`, same `hero.jpg`) rather than rewriting `Local`, so run.js's locked `Local` assertions (`sizes 100vw`, `width 800`) hold.
  - Context-delivery recordings and `inject-context.test.ts` assert which libraries are delivered (`## Library:` headers), never the checklist's text. No test pins checklist content; no model-facing input change stops the pass. `run.js` greps for the literal string `For remote images` in the checklist — the new rule goes in a different section and that text does not move or rename.
- **D5 — Verification.** Criterion 1 is guidance prose; proven by diff review of the named sections (design's "no presence test" — no grep guard added). Criterion 2 is proven by `bun run test:remote-image` at the real boundary (fixture Astro build through the real template, assertions on emitted `dist/index.html`).

## Read-first

- `.claude/skills/dev-build-astro/libraries/performance-checklist.md` — sections "OptimizedImage Component (Recommended)" and "Quick Wins Checklist / Images".
- `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` — `localWidths` construction, usage notes 1 and 6.
- `.claude/skills/dev-build-astro/test/remote-image/run.js`, `test/remote-image/site/src/pages/index.astro` — fixture and assertion harness (committed: `dd5080d`).
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — the 1920px intake cap the rule cites.

## Needed interfaces

No new interfaces. `OptimizedImage` props unchanged; `localWidths` gains one candidate.

## Waves

Wave 1 (3 units, disjoint paths, no shared resource):

| Unit | Owns | Work |
|------|------|------|
| U1 | `.claude/skills/dev-build-astro/libraries/performance-checklist.md` | D1 + D2 checklist half: add the painted-`sizes` rule and worked example under "OptimizedImage Component (Recommended)"; rewrite the "Quick Wins Checklist / Images" `sizes` item as a pointer to that section by name. Do not touch the "For remote images" text. |
| U2 | `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` | D3 (`localWidths` gains the source width) + D2 template half: rewrite usage note 6 to name the checklist section and drop its own two bullets. |
| U3 | none (already landed) | Test commit `dd5080d` on this branch proves criterion 2 red; implementers leave it in place. |

Docs checklist: no agent or human doc is affected beyond `performance-checklist.md`; quickref, subroutines and `_shared` carry no `sizes` rule (verified by grep over `.claude/skills/dev-build-astro/`).

## Verification

| Done-criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 — checklist section states the painted-width rule with worked example; Quick Wins item and template note point by name | Edited guidance text at the named sections: before, `sizes` taught by container width with no cover rule; after, the rule, example and both pointers present. Catches shipping no rule or a second copy | Reviewer reads `git show`/`git diff` of the checklist and template hunks; no command test (prose, by standing design) | seconds | any edit to either file's named sections |
| 2 — local image with `width` below half its source emits a srcset candidate at the source's own width; existing candidates and remote behavior unchanged | Emitted `dist/index.html` of the real fixture build: before, `CoverLocal` srcset is `[400w 640w 800w 1200w 1280w]` — no 1600w; after, it includes a candidate at the source width (1600w, read via sharp from `site/src/assets/hero.jpg`), keeps 400w/640w, and every remote/Local assertion still passes. Catches the under-fetch this leaf fixes | `akrogon run-check --name remote-image -- bun run test:remote-image` | minutes | `localWidths`, the fixture page, or astro/sharp versions change |

Red proof recorded at plan: `check remote-image: 1 ...check-remote-image-1792843552195-4011005.log` — `[FAIL] CoverLocal: srcset offers a candidate at the source width: ... 1280w vs source 1600`. Baseline head `89cec72` passed the same command (`check remote-image-baseline: 0 ...check-remote-image-baseline-1792843562773-4012015.log`), so only the new assertion is red. Deliberate-break for review: removing the source-width entry from `localWidths` turns `CoverLocal` red again.

## Risks

- **R1 — Guidance/behavior mismatch.** The checklist rule recommends `sizes` values that assume the source is offered; D3 makes the template actually offer the source at 1600w, so the rule and the component agree. Verified by the emitted `CoverLocal` srcset.
- **R2 — Remote regression.** `localWidths` is skipped for remote (`isRemote ? []`), and `REMOTE_WIDTHS`/Shopify handling untouched; run.js's Shopify/Unsplash assertions cover it.
- **R3 — Upscale candidates.** Adding the source width never exceeds the source (the `<= src.width` filter stays); the new assertions check no candidate exceeds it.

## Standing limitations

Design records a known deferred miss outside this leaf: the finished-site review's `image-delivery` row excuses an `object-fit: cover` crop and can pass an under-fetched cover image (fork Q2b, standing dissent B/C). Not changed here.
