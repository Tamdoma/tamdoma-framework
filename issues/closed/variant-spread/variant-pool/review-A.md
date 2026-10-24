# Review A: variant-pool

Base: `51285a0b0` (origin/main at review). Reviewed head: `0f63baec3` (post-rebase leaf tip; product head `ec6e98e84` + trailer-only `0f63baec3`). Diff reviewed: `git diff origin/main...HEAD` (25 files; generated `renderers/1.9.0/` + `1.9.0.json` spot-checked against modules.json and closure).

## Verdict: fix

## Fixes

### F1 `cards` columns module silently drops `section-background` photos

- Source: `bodyAsCards` (`scripts/render-page.ts`, added this leaf) iterates `photos` only for `placement === 'inline'`; unlike `bodyWithPhotos` it never builds a `sectionPhotos` map, so a photo with `placement: 'section-background'` is silently omitted. `photos.schema.json:32` sanctions the placement; `photo-emission.test.ts` proves it on the default path.
- Consequence today: a real 07-build site assigned `columns: 'cards'` with a `section-background` photo loses the image entirely — no halt, no markup. The photo contract (`_content_hashes` pins, P1 text-over-photo rule the reviewer enforces) is silently broken for the new module, and plan D2's explicit requirement ("inline photos and section-background photos keep working inside the cards") is unmet.
- Criterion hit: brief done-criterion 2 (every module in the new table must render its assigned state correctly — a module that drops a sanctioned input does not render it); plan D2.
- Expected repair: emit the section's `style="background-image: url('...')"` plus the `.bg-surface-card` wrapper on the `.body-card` whose `sectionId` matches, mirroring `bodyWithPhotos` (first photo per section wins), and extend `photo-emission.test.ts` or geometry with one cards+section-background assertion shown red on a deliberate break.

## Nits

### N1 `render-page.test.ts` stacking regex no longer requires `.layout-two-col` in the collapse selector
`\.layout-two-col[^{]*\{` also matches `.layout-two-col-left {`; if `.layout-two-col` were dropped from the 48rem list the test stays green while the real regression (desktop two-col at 360) ships. Deferred: no failure today; promotion evidence is a break removing `.layout-two-col` from the collapse list passing the test.

### N2 `two-col-left` puts the nav aside above body text at ≤48rem
DOM order (aside first) means stacked mobile shows the section-nav before content; siblings show it below/right. Deferred: readable and criterion-compliant today (360 sweep green); promotion evidence is a reviewer or readability rule ordering aside after content.

### N3 Doc test's `\b` matching lets `two-col` pass when only `two-col-left` is listed
A doc listing only `two-col-left` would satisfy the `two-col` assertion. Deferred: doc must name all four columns modules regardless; promotion evidence is a doc listing a superset id passing the missing-id check.

## Verification evidence

- `check variant-pool-criterion-1-4: 0` — 46 tests (pools ≥16, 15-site distinct spread both axes, doc names all ids).
- `check variant-pool-geometry: 0` — 38 tests, all pairwise ≥24px per slot at 1440, empty-meta hero pass, depth-0/depth-2 breadcrumbs, 360 overflow clean.
- `check variant-pool-renderer-expectations: 0` — 22 shipped versions reproduce; `expectations 1.9.0` and `current source reproduces frozen 1.9.0` pass.
- `akrogon verify` on `ec6e98e84`: green (`verify cheap: 0`).
- Deliberate-break red evidence recorded for all six new modules (`implementation/check-break-*.log`); each separation case fails when the module's distinguishing rule is removed.
- Byte-identity: `git status`/diff under `renderers/` + `test/fixtures/renderer-expectations/` shows only `1.9.0` additions.
- `Test-Change:` trailers present on all touched test-matched paths including the doc file (empty trailer commit `0f63baec3`).

## Docs

Reviewed doc page `rendered-satellite-review.md` Step 3 names every module id of the new version in both P2 axes. No AREA.md changed; no documented behavior beyond the doc page became stale.
