# check.review — slot A

- base: `c0d1796dd`
- reviewed head: `25694adbb`
- diff: `git diff c0d1796dd...HEAD` (21 commits; ~6.8k files, bulk is the two committed case trees + three recordings)

## Verification evidence

- `akrogon verify` → `verify leaf eceff5bef5ede841b5ef0f413339bb0f2486e569: green`, receipt reused for tree `9704305f` (the two commits after it are trailer-only, no tree change).
- `check c1a-verify: 0`, `check c4-records: 0`, `check c5-replay: 0` (37 tests), `check c6-rubric-pin: 0`, `check c7-spine: 0` (5/5), `check c123-fixtures: 0` (184 PASS), `check cheap: 0` — logs under `implementation/`.
- Live reading: `verify-rendered-review.ts` (requireProfileMeasured, bound loop, post-envelope round write), `satellite-review-records.ts` (FindingProfile parse + requireProfileP2Entry), `apply-review-repair.ts` (redraw path, REVIEW_PROFILE_UNAVAILABLE), `variant-assignment.ts` (fixture-verbatim change), `satellite-site-capture.ts` (stub profile), `page-measure.mjs` (EXPR_DESIGN_PROFILE), `satellite-review-spine.test.ts` (assertions are real: byte-identical render check, envelope item match, redraw-not-occupied, bound + defect halts), recorded `lookalike-15` site-review (14 profile findings, p2 fail naming site-2), rubric edit.

## Findings

### F1 — verify subroutine doc is stale (Fix)

`.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` is the phase's halt reference. The diff adds three new verify halts (`REVIEW_CAPTURE_RECAPTURE` on an absent `design_profile` block, `RENDERED_PROFILE_DEFECT`, `REVIEW_PROFILE_BOUND`) plus the profile-measured check between freshness and pair coverage, and post-envelope `judged-repairs.json` writes. The doc's flow steps and `## Halts` list cover none of them; its "A fresh affected review continues to the merge regardless of result" line is now wrong for the second-in-cycle fail. Realistic source: a worker reading the subroutine on a `REVIEW_PROFILE_BOUND` halt finds no documented meaning. Consequence: the halt reference misleads. Hits: doc-surface obligation on changed behavior; the plan's Doc surface claim that the blueprint's gate text "already covers" the bound does not hold — `satellite-network-v2.md` names no halt codes.

### F2 — quickref line the plan declared never landed (Fix)

`plan.md` Doc surface: "`dev-render-satellite/kit/quickref.md` gains one line noting the verify measured-profile halt and the profile repair route". `git diff` on that file is empty — no line exists. Realistic source: the plan's own declared doc surface. Consequence: operators/dev-render users have no discoverable pointer to the new halt or repair route. Hits: the declared plan deliverable.

## Verdict

`fix` — two doc-surface Fixes, both small and confined to named files. Everything else judged clean: the profile-check wiring, bound semantics, parser enforcement, spreader redraw, fixture-verbatim carve-out, case machinery, recordings (real G2 runs, priors all pass) and spine test all match plan decisions D1–D8 and the checks pass on the reviewed head.
