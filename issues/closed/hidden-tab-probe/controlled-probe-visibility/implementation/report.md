# Implementation report: controlled-probe-visibility

Base `472a63edb`; head `3eb4073a9` (leaf branch `controlled-probe-visibility`, 2 commits: `64f7f60fd` red tests, `3eb4073a9` product+doc). Serial-solo run (plan regrouped: remaining work was one unit whose proof needed the product export; see plan.md Implementation notes). No workers, no refresh moves (branch stayed on tip).

## Changed files

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` — new exported `ensureDocVisible(browser, target, read_state)` (activateTab then measured `document.visibilityState`; trusts only the measurement); called after every click in `probeControls` (open + modal close) and before the snapshot in `loadState` (both sync and async, after each control click). Still hidden → control entry `document_hidden: true`, `probeItem` records `status='unknown'` + `status_reason='document_hidden'`; `loadState` returns `{unknown, reason}` → `loads.<state>='unknown'` + `loads.<state>_reason='document_hidden'`. `clickSnapExpr` post-scroll poll: `hit = visible || (stable && !__mpAnimating(sel))` — stable geometry no longer ends the poll while a finite running/pending animation targets the element or an ancestor; infinite animations never hold it. `runMotionProbe` gains the `read_state` seam plumbed to the step (design's sanctioned seam).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — `document_hidden` unknown judged as harness coverage gap: never P1, never a design repair, never pass evidence; findings carry a re-measure `next_action`.
- `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/{fade.html,probe-map-fade.json}` — new fixture: `fade-panel` (175 ms opacity transition, reduced-motion instant) + `never-panel` (control has an effect, target stays `display:none`).
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/{run.js,motion-probe.spec.ts}` — `fade` page registered; spec case observes both items before/after/reduced/js_off.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts` — new real-browser bun test (4 cases). Not added to `skills:typecheck`: `motion-probe.mjs` has no `.d.mts` (out of scope).
- `package.json` — `test:motion-probe` = `run.js && bun test …/motion-probe-visibility.test.ts`.

## Criterion proof (commit 3eb4073a9 unless noted)

1. `visible` for the fade toggle through real probe + adapter — `check crit16-runner: 0` `implementation/check-crit16-runner-1792918907044-136024.log` (was red on main: `MISMATCH fade/fade-panel after.visible: expected true, got false`, `check-crit16-runner-1792918592317-48948.log`). ~90 s.
2. `control_no_effect` — `test:variant-review` `probe-no-effect` PASS, `check crit2-variant-review: 0` `implementation/check-crit2-variant-review-1792918938736-242990.log` (~4 min); `run.js` `disconnected` comparisons green in the criterion-1 run; `not_visible` — `never-panel` status asserted in `check-crit2345-visibility-1792918824018-91583.log` (~29 s).
3. Hidden→visible after activation measured — covered-tab case in the same bun test (real `'hidden'` observed, activated to `'visible'`); record leg is criterion 1.
4. Still hidden → `unknown`/`document_hidden` + `loads.*` unknowns with reasons — same bun test, `read_state` seam forced `'hidden'`, real browser/fixture.
5. Review text — direct review of the changed instruction: `rendered-variant-review.md` Step 2 names `document_hidden` unknowns a harness coverage gap (never P1, never design repair, never pass evidence) with a re-measure `next_action`. The earlier prose-token test was removed at review (check.review F1): it judged wording, not function. Agent compliance unproven: no model run (per design).
6. Existing fixture statuses — criterion-1 run compares all four existing pages + `never-panel` item-by-item: clean.

## Checks

- `akrogon verify` on `3eb4073a9`: green — `verify leaf 3eb4073a9bf38ff8c590b972a8a0b088acc18fc4: green`, `check cheap: 0 implementation/check-cheap-1792918973162-269108.log`.

## Repair rounds

- check.review F1 (2026-10-25): removed the prose-token test case and the test-only `REVIEW_DOC` path from `motion-probe-visibility.test.ts`; criterion 5's proof remapped to direct review of the instruction (above). Repair commit `d8ef1e585` (post-repair head); three browser cases re-verified green — `check crit234-visibility: 0 implementation/check-crit234-visibility-1792919138222-372614.log`; `akrogon verify` green — `check cheap: 0 implementation/check-cheap-1792919180069-417300.log`. Reviewed head was `3eb4073a9`, repair head `d8ef1e585`.

## Known limitations

- `document_hidden` prose compliance by a live reviewing agent is unproven (no paid model run; design defers it).
- The hidden-branch controls entry records `effect:false` as a placeholder; the `unknown` status supersedes it in judgment.
- Shared file note stands: `gate-repair-verdict` also edits `rendered-variant-review.md`; whichever lands second rebases.
