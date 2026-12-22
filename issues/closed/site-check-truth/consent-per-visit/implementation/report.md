# Implementation report: consent-per-visit

## Refresh

- Fetched `origin/main`; rebased branch `consent-per-visit` onto it with `--no-rerere-autoupdate` before coding, no conflicts.
- Prior base `09af4f928940bd6f870c4602ec39e1786eed98ba`, new base `388b20b0add5cf54eb1f069a1e4c96e003b62225`.
- Prior head `09af4f9289` (no leaf commits), new head `0f348e9200ac4369b3d391844ddaad88ead325da`.

## Changed files

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`
  - `EXPR_CONSENT_STATE` gains `accept_visible`: a `[data-consent-accept]` passes `checkVisibility({checkVisibilityCSS: true, checkOpacity: true})`.
  - `routeScrollEvidence` clicks whenever `first_visit.accept_visible` is true (covering or in-flow), via `click_xy` at the clamped centre of the first visible marked element (`EXPR_CONSENT_ACCEPT_POINT`; G2 mechanism, recorded in plan.md Implementation notes). After a successful click it re-reads consent state and first-screen positions; `consent.measurements.after_click_first_screen` holds that read (null when no click attempted). Stub shape gains the same key as null.
  - `captureRoute` opens one case browser per route and width with `openCaseBrowser`, captures through it, and closes it in `finally` with `closeCaseBrowser`.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`: Step 1 consent description and first-tile/later-tile sentence, `first-screen` table evidence, and the `first-screen` rule now name recorded accept visibility and `after_click_first_screen` (criterion 8).

No test files changed; no `Test-Change:` trailer applies (plan.md).

## Proof

Criteria 1-7: recorded run of the real capture (`recorded-run.ts` in the leaf folder, built at the red run in plan.md). No kept browser test added, per the design's standing interpretation and plan.md.

- Command: `akrogon run-check --name criteria-green -- bun /home/ivan/Work/infra/tamdoma/framework/issues/open/site-check-truth/consent-per-visit/recorded-run.ts`
- Commit: `0f348e9200` code under test (run before commit on the same tree; head unchanged since).
- Result: exit 0, `RESULT PASS`, 18s wall. Log: `implementation/check-criteria-green-1797549485450-1803734.log`.
  - C1 PASS: `first` and `second` at 360 and 1440 all `first_visit.accept_visible=true`; `first` covers "Add to basket" at both widths.
  - C2 PASS: inflow before=true, after=false, clicked set, covered=[] at both widths.
  - C3 PASS: ghost before=true, after=false at both widths (transparent first button passed over).
  - C4 PASS: noop clicked set, after=true at both widths.
  - C5 PASS: inflow buy top before=361, after=110 at both widths.
  - C6 PASS: plain clicked=null status=complete; overlay found=true identified=false, buy covered, clicked=null, at both widths.
  - C7 PASS: CDP browser contexts 0 after good capture and 0 after the forced-fail capture (baseline 0).

Criterion 8: reviewing seat reads `finished-site-review.md` Step 1 (line 69), the `first-screen` row (line 90) and its rule (line 96). A read-only helper docs check on the base-to-head diff (388b20b0ad..0f348e9200) found no false statement added or standing and no missing listing entry; `arch-create-ia/libraries/product-page-guide.md:79` remains true and was left unchanged.

Cheap checks before the slow run:

- `akrogon run-check --name typecheck-targeted -- bunx tsc --noEmit -p tsconfig.skills.json`: exit 0. Log `implementation/check-typecheck-targeted-1797549461894-1803110.log`.
- `akrogon run-check --name stub-tests -- bun test ./.claude/skills/test-verify/test/site-capture.test.ts`: exit 0, 14 pass, 0 fail. Log `implementation/check-stub-tests-1797549465778-1803410.log`.

Final gate:

- `akrogon verify` on committed head `0f348e9200`: green (`verify leaf 0f348e9200...: green`). Setup and cheap logs in `implementation/` (`check-setup-1797549548632-1808477.log`, `check-cheap-1797549558263-1808477.log`); about 1.5 min wall from log timestamps.

## Known limitations

- Criterion 5's measured before-top on this head is 361, not the 110 plan.md estimated from base; the criterion (after < before) holds at both widths.
- A visible accept control whose centre sits outside the viewport at scroll 0 gets a clamped edge point; the recorded pages and the usual fixed/in-flow bars sit in the first screen.
