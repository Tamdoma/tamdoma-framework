# Review A: cover-image-sizes

Base: `89cec7291` · Reviewed head: `ee59d1963` · Reviewed 2026-10-24

## Scope checked

Diff `89cec7291..HEAD`: `libraries/performance-checklist.md` (+19/−1), `kit/pattern-optimized-image-template.astro` (+2/−4), test commit `dd5080d0f` (run.js +40, index.astro +2). No files outside the plan's owned surfaces; none of the design's exclusions touched.

## Verification

- D1/D2: rule text in "OptimizedImage Component (Recommended)" states painted CSS width `max(box width, box height × image width / image height)`, real layout constraint (not copied `min-height`), active source's aspect, no DPR multiply, contained keeps box width, 1920 intake cap named. Worked tall-cell example present verbatim from the locked decision. Quick Wins `sizes` item (line 686) and template note 6 are pointers naming the section; section heading exists at line 37. `For remote images` block untouched (line 340); `run.js`'s `checklist: remote images guidance present` PASS confirms.
- D3: `(src as ImageMetadata).width` appended inside the existing filter/dedupe/sort. `src` contract: `isRemote` covers every string; a non-URL string throws, so the local path's `src` is always `ImageMetadata`. The `≤ src.width` filter keeps the new candidate from ever exceeding the source. `imageWidth`/`imageHeight`, emitted `width`/`height`, `src`, `REMOTE_WIDTHS`, Shopify and non-CDN remote paths unchanged.
- Criterion 2: `check remote-image: 0 implementation/check-remote-image-1792844025744-4187303.log` on the head — `CoverLocal: srcset offers a candidate at the source width` PASS (1600w present, all candidates ≤1600), `Local`/`ShopifyLcp`/`Unsplash` assertions PASS, proxy control `attempted fetch rejected`. Log's `no network attempts` FAIL is the harness's deliberately injected fetch asserting `status === 1` — expected, not a defect.
- `akrogon verify` green: `verify cheap: 0 .../check-cheap-1792844095876-20107.log`, `verify leaf ee59d1963: green`.
- Report `implementation/report.md` complete; planned commands named match what ran; frozen test files unchanged since `dd5080d`; `Test-Change:` trailers present and correctly cite added cases with no expectation changes.
- Doc sweep: no other `sizes` rule lives in the skill (README examples are usages, not rules); pointer targets resolve.

## Findings

### Nits

- N1 — Template usage note 1 still enumerates candidates as "400/800/1200 plus the rendered width and 2x it, capped at the source width" without naming the now-always-offered source width. Not false (those are all still offered; the cap clause is accurate), just an incomplete enumeration in a comment. Consequence today: none — no consumer behavior changes and the emitted set is a superset. Deferred because the fix is comment polish outside the locked decision text. Would promote to Fix if a consumer is shown to mis-wire `sizes` from this enumeration.

## Verdict

`nits`
