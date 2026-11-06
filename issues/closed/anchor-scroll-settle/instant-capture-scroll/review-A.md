# Review A: instant-capture-scroll

Slot A, check.review, 2026-11-05. Blind review (no contact with B). Base `d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851`, reviewed head `e0b739933663bd0fcd0b820faca923728e9db038` (3 commits: test, fix, test-correction).

## Diff vs plan/design

`page-measure.mjs` (+9/−2) implements the locked decisions exactly:

- D1: `captureAnchor` runs the `setProperty('scroll-behavior','auto','important')` evalVoid after the first `navigateTab` and before `EXPR_FIRST_VISIBLE_H2_ID` + fragment navigation — matches the design correction's placement and form (one expression, `document.body?.` guarded, `!important` kept).
- D2: `captureScrolled` drops the `innerHeight` probe + `bcOk ['scroll', ...]` pair for one `evalVoid` `scrollBy({top: Math.round(innerHeight*1.5), behavior:"instant"})` — rounded 1.5-viewport delta preserved.
- D3/D4: no other product file; tests landed in the planned file. `git diff` shows no package, renderer bundle or blepsis file — `['scroll']` stays in `SERVE_OPS` (session op whitelist, unchanged, no remaining caller in the tree).
- Exclusions held: focus-order walk, finished-site-review `scrollIntoView`, `EXPR_*` readers, `navigateTab`, `closePage` all untouched.

## Verification evidence

- `check c1-smooth-landing: 0` (implementation/check-c1-smooth-landing-1793875687841-396078.log): smooth anchor `target_visible:true`/`covered_by_pinned:false` + PNG, `scroll_y` exactly 1200, clamped 600 on the short page, smooth-covered still covered. Red at planning was confirmed (`target_visible:false`, the site-2 halt shape) — fail-before/pass-after shown.
- `check c2-hidden-covered: 0`, `check c3-non-smooth: 0`, `check c4-measurement-id: 0` — all planned commands green on the reviewed head.
- `akrogon verify` on `e0b7399336`: green receipt.
- The one mid-implement red (`-383265`, expected 600 got 718) was a wrong test fixture, corrected under the named exception with a `Test-Change:` trailer and real output cited; the corrected test then went green — a test-correction, not a defect.

## Docs

No documented behavior changed. `rendered-review-prep.md` describes captures only as "scrolled past the first screen" and "an anchor arrival at 1440" — still true. No `AREA.md` in the diff; `page-measure.d.mts` unchanged and still accurate for the emitted shapes.

## Findings

None at the Fix bar:

- The instant override cannot widen what passes (signpost 3a): hidden and covered cases stay red-through-green (`c2` proof, plus the new smooth-covered case). `:target`, `scroll-margin-top`, visibility and rect hit-tests are untouched.
- Fresh-tab-per-capture means the override never leaks to other measurements (fork C finding).
- `eval` is already a `SERVE_OPS` member — the two new calls ride the existing session path.
- `report.md` matches reality: commits, refresh (base `e429308` → `d3ea4ee1b0`), proofs and the test correction are all recorded; no skipped or filtered planned test.

Nit candidates considered and dropped: PNG "at the destination" is proven by `existsSync` + the state read under unchanged op ordering (screenshot before state eval), matching suite convention; hard-coded 1200/600 expectations rest on deterministic fixture geometry, not runtime flakiness.

## Verdict

`ready` — all four done-criteria have green proofs on the reviewed head, diff matches plan and locked design, `akrogon verify` green.
