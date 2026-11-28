# Review A: link-states-stay-readable

Slot A, check.review, 2026-11-25. Base `90087820c2`, reviewed head `c1243e6df7`.

## Verification evidence

- Implement proofs on `c1243e6df7` (report): C1 2 pass plus expectations sweep, C2-C6 8 pass, C7 exit 0, C8 1 pass. `akrogon verify` green on `c1243e6df7`. No code changed since, so no rerun.
- Review run, committed site-2 seed plus committed site-2 package, unstubbed save check: `bun .claude/skills/_shared/scripts/check-site-design.ts <staged site-2>`, exit 0, 8 `state contrast unmeasured` lines. Log `implementation/check-review-site2-stderr-1795570324986-532258.log`.
- Review probe of the same preview's `main p > a` (Playwright, dark scheme): log `implementation/check-review-wrap-probe-1795570399880-878596.log`. At 1440 the link "EPA is revising its specificat…" spans 2 lines. The centre of its bounding box does not hit it, while the centre of its first line box does.
- No `AREA.md` in the diff. No paid runs, matching the report.

## Fix

F1. The hover aim misses links that wrap onto two lines, and lists them as "does not hit-test".
- Defect: `EXPR_STATE_CONTRAST_AIM` in `.claude/skills/_shared/libraries/page-measure.mjs` aims at the centre of `getBoundingClientRect()`. For an inline link split over two lines, that box covers both line fragments. Its centre can land on the paragraph between them or on a sibling link, so the target is skipped as not hit-testing.
- Realistic source: committed homepage-chain site-2 body copy (content-weaver anchors written as long phrases) under the committed site-2 package. In the review run, 4 of the 8 unmeasured lines are visible, uncovered body links:
  - `360 dark hover … main > p:nth-of-type(4) > a:nth-of-type(2): hover target does not hit-test (topmost … p:nth-of-type(4))`
  - `1440 dark hover … p:nth-of-type(4) > a:nth-of-type(1): … (topmost … a:nth-of-type(2))`
  - one more at 360 and one at 390
  The probe confirms the 1440 case is a 2-line wrap whose first line box hit-tests.
- Consequence today: on real content those body links are never hovered at the widths where they wrap. Their hover contrast goes unmeasured, and stderr gives a false reason. A long anchor that wraps at all four widths, the shape content-weaver writes, would never be hover-measured, and a body-link hover color below AA on it passes the save.
- Criterion: done-criterion 2 (hover text below AA is refused) and 3 (only a target that does not hit-test is listed unmeasured, and these targets do hit-test).
- Repair: aim at a line box that hit-tests, for example the centre of each `getClientRects()` entry in turn. Add one reproduction case shown red on this head: a wrapped body link whose hover color fails is refused.

## Nits

N1. The off-screen skip link (`html > body > a`, topmost none) prints one unmeasured hover line per width and scheme on every save. That is 4 of the 8 lines in the review run.
- Deferred because the report lists it as a known limitation, the focus pass measures the skip link, and no outcome is wrong.
- It becomes a Fix if a writer or repair seat acts on the noise. For example, a site-design-repair recording that tries to fix the skip link.

N2. A package `:has()` rule outside an opened details (`header:has([open]) a`) is not measured. It is a known limitation, has no real source, and is outside the criteria.

## Docs

The changed behavior is documented in `dev-render-satellite/SKILL.md` (1.19.0 line) and `SITE_PACKAGE_RULES`, and both match the code. No other documented behavior changed.

## Verdict

fix (F1)
