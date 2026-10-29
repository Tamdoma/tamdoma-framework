# Plan: anchor-visible-target

Bug fix, slot A synthesis. Brief and design agree; design items taken verbatim from `issues/chart/satellite-sameness/forks/sameness-rules.md` (item 2) plus leaf-review corrections.

## Decisions

- D1: In `captureAnchor`, after `setViewport`, navigate the tab to the bare `url`, evaluate `EXPR_FIRST_VISIBLE_H2_ID` (new expression: first `h2[id]` in DOM order with `checkVisibility({checkVisibilityCSS:true})`), then run the existing fragment navigation `navigateTab(url + '#' + (visibleId ?? anchorId))`, then the existing screenshot + `EXPR_ANCHOR_STATE` eval. Open: browser, viewport, base navigation, pick, fragment navigation, measure.
- D2: No visible `h2[id]` falls back to the caller's `anchorId` (the job's planned first source id), which then measures `target_visible false` truthfully. No new measured shape, no id field.
- D3: `firstHeadingId` stays the job gate; `satellite-site-capture.ts` and `verify-rendered-review.ts` are unchanged. `AnchorMeasure`/`page-measure.d.mts` unchanged (signature and shape stable).
- D4: The pick runs at the final viewport so media-query-hidden headings measure as rendered; the fragment-only `Page.navigate` returns no `loaderId` (verified in blepsis `navStr`, cdp-core.mjs:1663-1673), so the second `navigateTab` is a same-document anchor arrival with no load wait.
- D5: Invalidation is unchanged: `measurementIdentity` already hashes `page-measure.mjs` source into the manifest `measurement_hash`, so stored captures refresh through the existing path.

## Read-first

- `.claude/skills/_shared/libraries/page-measure.mjs` — `captureAnchor` (~L1354), `EXPR_ANCHOR_STATE` (~L389), `JS_PINNED_COVER` (~L230), tab helpers (~L1101-1158).
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `firstHeadingId` (~L245), `stateCaptureJobs` (~L344), capture call site (~L512).
- `.claude/skills/_shared/libraries/page-measure.test.ts` — `FIXTURE_HTML` and anchor tests (~L150-340).
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — `writeFixtureSite`, stub-capture tests.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` L73 — the consumer's fail line for the `anchor` state.
- `learnings/LESSONS.md` — 2026-10-24 `Test-Change` trailer rule (one line per touched test path).

## Interfaces needed

- `evalOnPage(browser, target, expr)`, `navigateTab`, `setViewport`, `openBlankTab`, `closePage`, `bcOk` — all existing exports in `page-measure.mjs`.
- New module constant `EXPR_FIRST_VISIBLE_H2_ID` beside `EXPR_ANCHOR_STATE`; not exported, so the `.d.mts` stays unchanged.

## Open limitations (accepted, recorded for review)

- L1: `checkVisibility({checkVisibilityCSS:true})` reports `content-visibility:auto` elements hidden while off-screen, so an off-screen auto-target would be skipped for a later heading. Emitted site CSS does not use `content-visibility` on h2; locked rule, not reopened.
- L2: `firstHeadingId` matches double-quoted `id="..."` only; the DOM pick accepts any attribute quoting. A page whose first `h2` uses single-quoted ids would pick a heading earlier than the regex gate's. Dist emitters quote attributes with double quotes; accepted divergence.

## Waves — serial-solo (one unit)

Every wave holds exactly one unit, so A implements the plan itself; no workers.

- W1/U1: `.claude/skills/_shared/libraries/page-measure.mjs` — add `EXPR_FIRST_VISIBLE_H2_ID`, apply D1/D2 inside `captureAnchor`. No other owned path; `satellite-site-capture.ts` untouched.

## Checklist

| Path | Change |
|---|---|
| `.claude/skills/_shared/libraries/page-measure.mjs` | D1/D2 implementation |
| `.claude/skills/_shared/libraries/page-measure.test.ts` | three new tests (already written, committed ahead of product code) |
| `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` | one new gate test (already written) |
| docs | no doc affected: `rendered-satellite-review.md` L73 already describes the fail rule by field name; no `page-measure` doc exists |

## Criteria → proof

### C1 — hidden first `h2[id]`, later visible one measured `{target_visible:true}`, page scrolled there; fields unchanged (red on base)

- Test: `page-measure.test.ts` → "anchor capture targets the first rendered-visible h2, not the first in source". Fixture hides `#sec-1` unconditionally and `#sec-2` only at `min-width:1200px`; at the 1440 capture viewport the first visible h2 is `sec-3`. Asserts exact shape `{target_visible:true, covered_by_pinned:false}` — `target_visible` requires a painted in-viewport rect (scroll happened), the two-key `toEqual` locks the field set, and `location.hash` must hold `sec-3` or the eval reports false.
- Boundary: real browser via `launchIsolatedBrowser` at `captureAnchor`, the consumer-facing entry.
- Proof command: `akrogon run-check --name c1-anchor-visible-pick -- bun test --isolate -t "anchor capture targets the first rendered-visible" ./.claude/skills/_shared/libraries/page-measure.test.ts`
- Base run: RED — `{target_visible:false, covered_by_pinned:true}` (navigated to hidden `sec-1`; the zero-rect hit-test clamps into the pinned header). Check: `check-c1-anchor-visible-pick-1793225492991-4045752.log`, exit 1.
- Size: seconds. Rerun trigger: `page-measure.mjs` or the test file changes; replayed by `checks.cheap` consumers that run this file (none in package.json — the criterion test is the rerun).
- Conditions checked and their cases:
  - "first visible, not a later one" — same run: the fixture puts two hidden h2s before `sec-3`; skipping only the first hidden one would pick `sec-2` (hidden at 1440) and report false. Pick ordering itself is guarded by C2's case.
  - "pick after the viewport is set" — TE4: `navigateTab(url)` + pick + `setViewport` reordered on the implemented sketch picked `sec-2` (visible at the ~780px default viewport, hidden at 1440) → `{false,true}`. Check: `check-te4-pick-before-viewport-1793225576086-4089325.log`, exit 1.
  - "fragment navigation, no scrollIntoView" — TE3: fragment navigation replaced with `eval scrollIntoView` on the implemented sketch left `location.hash` empty → `{false,false}`. Check: `check-te3-scrollintoview-1793225570256-4085932.log`, exit 1.
  - "no id field" — the exact-shape assertion fails on any added field; run inside the same test.
  - Sanity on the implemented sketch: all four anchor tests pass. Check: `check-impl-sanity-1793225562331-4074820.log`, exit 0.

### C2 — first `h2[id]` visible captures that heading (kept)

- Test: `page-measure.test.ts` → "anchor capture keeps the first visible h2 when it is the covered target". Fixture keeps the global `scroll-margin-top` but zeroes `#sec-1`'s, so a first pick lands covered under the pinned header while a later pick would measure clear. Asserts `{true, true}`.
- Proof command: `akrogon run-check --name c2-first-covered -- bun test --isolate -t "anchor capture keeps the first visible" ./.claude/skills/_shared/libraries/page-measure.test.ts`
- Base run: PASS (kept behavior). Check: `check-c2-first-covered-1793225618644-4105033.log`, exit 0.
- Violation case: TE1 — `reverse().find` on the implemented sketch picked `sec-2` → `{true,false}`. Check: `check-te1-pick-last-1793225623950-4106253.log`, exit 1.
- Existing reinforcements: "nav-chrome ops measure a synthetic fixture page" and "package chrome … pkg-anchor" capture `sec-2` clear; unchanged.
- Size: seconds. Rerun trigger: same as C1.

### C3 — visible target under pinned header measures `covered_by_pinned true` (kept)

- Test (existing): `page-measure.test.ts` → "a fragment arrival under the pinned header still reports covered"; pkg variant "covered-anchor.html" path in the package suite.
- Proof command: `akrogon run-check --name c3-covered-pinned -- bun test --isolate -t "fragment arrival under the pinned header" ./.claude/skills/_shared/libraries/page-measure.test.ts`
- Violation case: TE0 — `covered()` forced `false` on the implemented sketch → `covered_by_pinned:false`. Check: `check-te0-covered-off-1793225652757-4117456.log`, exit 1.
- Size: seconds. Rerun trigger: same as C1.

### C4a — all `h2` ids hidden measures first source id, `target_visible false` (kept)

- Test: `page-measure.test.ts` → "anchor capture reports the truth when every h2 id is hidden" (`h2[id]{visibility:hidden}` fixture keeps elements in flow, asserts `target_visible === false`, plus per-id `:target::after { content:url('/hit-<id>.png') }` beacons read back through the `serveStatic` request log — `/hit-sec-1.png` present proves the browser navigated to the passed source-first id).
- Proof command: `akrogon run-check --name c4a-all-hidden -- bun test --isolate -t "anchor capture reports the truth" ./.claude/skills/_shared/libraries/page-measure.test.ts`
- Base run: PASS (kept). Check: `check-c4a-all-hidden-1793225541985-4064614.log`, exit 0 (first form, `display:none`, `target_visible` only). Repaired case on `6625c1765`: `check-c4a-all-hidden-1793226261866-433204.log`, exit 0.
- Condition "the passed source-first id is the fragment target": proven by the beacon assertions (repaired in check.fix per review-B F1 — the first form could not observe the selected fragment at all). Deliberate-break evidence on the repaired case, run before the test commit: `visibleId ?? ''` navigates no fragment → no beacon fetch, red (`check-cf1-break-empty-1793226237920-412780.log`, exit 1); `visibleId ?? 'sec-2'` navigates the wrong hidden id → fetches `/hit-sec-2.png` only, red (`check-cf1-break-wrong-1793226243789-413701.log`, exit 1); the correct `visibleId ?? anchorId` fetches `/hit-sec-1.png`, green (`check-cf1-all-hidden-current-1793226247708-419195.log`, exit 0).
- Incidental note: `covered_by_pinned` reports `true` on a hidden target under a pinned header (zero-rect hit-test clamps into the header area); the review fail line keys off `target_visible`, unchanged either way.
- Size: seconds. Rerun trigger: same as C1.

### C4b — no `h2` id on the longest page → no anchor job (kept)

- Test: `satellite-site-capture.test.ts` → "a longest page with no h2 id emits no anchor capture" (stub `captureSite`; asserts `/b` captures = `["scrolled"]`).
- Proof command: `akrogon run-check --name c4b-no-h2-gate -- bun test --isolate -t "no h2 id emits no anchor" ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`
- Base run: PASS (kept). Check: `check-c4b-no-h2-gate-1793225540716-4064616.log`, exit 0.
- Violation case: TE2 — `firstHeadingId` returning `"fallback"` instead of `null` emitted an anchor job → `["scrolled","anchor"]`. Check: `check-te2-gate-always-id-1793225579650-4092955.log`, exit 1.
- Size: seconds (no browser). Rerun trigger: `satellite-site-capture.ts` changes.

### C5 — fragment navigation after viewport, no scrollIntoView

- Locked by C1's test as described above: `EXPR_ANCHOR_STATE` reads `location.hash`, so any non-navigation scroll leaves the hash empty or stale and fails the C1 assertion; the media-query-hidden `#sec-2` fails any pre-viewport pick (TE3/TE4 reds recorded under C1).
- Proof command: the C1 command (one invocation proves both criteria).
- Size: seconds. Rerun trigger: `page-measure.mjs` changes.

## Implementation notes

- Keep the comment about viewport-before-fragment navigation accurate: the pick's base navigation also runs at the final viewport.
- No `.env` names in the design; `akrogon status` reports no `Missing:` lines. No grants needed beyond the local browser test runs already executed.
- The test commit carries `Test-Change:` trailers, one line each, for `page-measure.test.ts` and `satellite-site-capture.test.ts` (new cases inside existing files).
