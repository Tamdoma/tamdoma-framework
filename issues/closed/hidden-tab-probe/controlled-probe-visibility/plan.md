# Plan: controlled-probe-visibility

Slot A synthesis, phase `plan.synthesis`. Source: `brief.md` + `design.md` (locked, chart fork `visible-measurement`).

## Decisions

- D1 — Probe-local activate-and-verify step `ensureDocVisible(browser, target, read_state=None)` in `motion-probe.mjs` (design 1a). It calls `activateTab` (which swallows errors) then reads `document.visibilityState` through `read_state`; `read_state` defaults to the `evalOnPage` eval, and the verdict trusts only the measured state, never the activate call. Returns the measured state; callers treat `'hidden'` as unmeasurable.
- D2 — `probeControls` runs the step after each click: after a toggle's `bc click` before `clickSnapExpr`, and after a modal's close click/Escape before the post-close snap. Still hidden → the control entry records `document_hidden: true`, the loop breaks; `probeItem` maps that to `status='unknown'`, `status_reason='document_hidden'` (never `not_visible`).
- D3 — `loadState` runs the step after each control click and once before the snapshot on both sync and async paths. Still hidden → `{status: 'unknown', reason: 'document_hidden'}`; `measureLoads` writes `loads[key]='unknown'` plus `loads[key+'_reason']='document_hidden'`, the same sibling pattern unmapped items use. `loads.initial` is untouched (design exclusion: initial/scrolled paths unchanged).
- D4 — `clickSnapExpr` post-scroll poll stop rule (design 2a): `hit = snap.visible || (stable && !__mpAnimating(sel))`. `__mpAnimating` = an animation in `running` or `pending` play state with finite `iterations` (`getTiming().iterations !== Infinity`) on the target or one of its ancestors, via per-node `getAnimations()` (covers exactly the design's target+ancestors set). An infinite spinner can never hold the poll to deadline; `visible` still ends it at once.
- D5 — `loads{}` readers audit (the design's open question). Readers: `test/motion-probe/run.js` comparison (string-compares `loads.reduced_motion`/`js_off`; a `document_hidden` item would land in the `status=='unknown'` unmapped branch requiring `next_action` — it must never reach that branch on the visible-tab fixtures, which holds by construction since their tabs activate); `review-variants.mjs` self-test checks `probe-pass`/`probe-no-effect`/`probe-unmapped` (string-compare load values, fixtures unaffected); `motion-probe-reasons.test.ts` (unmapped path only); `rendered-variant-review.md` (updated, D9); `motion-probe-judgment` fixture + SKILL closed status list (`unknown` is already in the vocabulary; `document_hidden` is a `status_reason`, not a status). No `loads{}` reader needs a code change for the new value.
- D6 — `runMotionProbe(browser, url, map, read_state=None)` gains the seam plumbed to `ensureDocVisible`; the design's "narrow seam in the probe's own visibility step" (never an injected finished record).
- D7 — New fixture `fade.html` + `probe-map-fade.json` with two controlled items: `fade-panel` (`#fade-btn` toggles a class, `transition: opacity 175ms`, `@media (prefers-reduced-motion: reduce)` makes the transition instant) and `never-panel` (`#never-btn` toggles only `aria-expanded`, panel stays `display:none`). Registered in `test/motion-probe/run.js` `PAGES` and the spec's `PAGES`/`PageName` with an `observe`-compatible test.
- D8 — New kit test `kit/scripts/lib/motion-probe-visibility.test.ts` (real `launchIsolatedBrowser` + `serveStatic` on the committed fixture dir, same shape as `playback-probe.test.ts`). Wired into `test:motion-probe` (run.js && bun test of the file) and the `skills:typecheck` file list.
- D9 — `rendered-variant-review.md` P1 list: a `document_hidden` unknown is a harness coverage gap — never a P1, never a design repair, never pass evidence; name it in findings with a `next_action` (re-measure under a visible tab). No model run: agent compliance is unproven and stated so in the report.
- D10 — Shared file: `gate-repair-verdict` (issue review-halt-repairs) also edits `rendered-variant-review.md`; whichever lands second rebases. No blocked-by.

## Read-first

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` — `probeControls`, `loadState`, `measureLoads`, `probeItem`, `clickSnapExpr`, `POLL_HELPER`, `WAIT_DEADLINE_MS`
- `.claude/skills/_shared/libraries/page-measure.mjs` — `activateTab`, `evalOnPage`, `openBlankTab`, `bcOk`
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/{run.js,motion-probe.spec.ts,serve.mjs,fixture-server.mjs}` — runner + observer contract
- `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/` — fixture + map shape (`accordion`, `disconnected`)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` — real-browser bun:test pattern
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` — self-test probe cases (probe-pass, probe-no-effect, probe-unmapped)
- `.claude/hooks/tests/motion-probe-reasons.test.ts`, `motion-probe-judgment.test.ts` — closed vocabularies
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — Step 1.5/Step 2 text

## Interfaces

- `runMotionProbe(browser, url, map, read_state: Callable | None = None)` — unchanged record shape.
- `ensureDocVisible(browser, target, read_state=None) -> str` — exported; returns measured `document.visibilityState` after activation.
- Record: `status_reason: 'document_hidden'`; `loads.<state>_reason`; control entry flag `document_hidden: true`. Status vocabulary `visible | not_visible | control_no_effect | unknown` unchanged.
- In-page: `__mpAnimating(sel)` helper inside `clickSnapExpr` only.

## Waves

- Wave 1, unit T — test inputs: `test/variant-review-fixtures/probe/{fade.html,probe-map-fade.json}`, `test/motion-probe/{run.js,motion-probe.spec.ts}`, `kit/scripts/lib/motion-probe-visibility.test.ts`, `package.json` (`test:motion-probe`). Shared test resource: the committed fixture dir and the real browser adapter. LANDED (red) as `64f7f60fd` at plan.synthesis. (Not added to `skills:typecheck`: `motion-probe.mjs` has no `.d.mts`, unlike `playback-probe.mjs`; writing one is out of scope.)
- Wave 2, unit P — product + doc: `kit/scripts/lib/motion-probe.mjs` and `subroutines/phases/rendered-variant-review.md`. One unit: the doc's proof (criterion 5) rides the same test file as criteria 3/4, whose export P provides, so the doc edit cannot be proven separately first.

## Implementation notes (2026-10-25)

- Serial-solo: with T landed, every remaining wave holds one unit (P's proof is the doc case's harness, so P and D collapse into one ordered unit). A implements alone; no workers.

## Done-criteria → proof

1. Fade toggle records `visible` through the real probe + adapter — command `bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js` (Playwright observes `after.visible=true`; probe must match). Test: spec `fade:` case + `probe-map-fade.json`. Size: minutes. Rerun trigger: `motion-probe.mjs`, the fixture, or the runner changes. Red evidence (main, recorded): `MISMATCH fade/fade-panel after.visible: expected true, got false` — `check crit16-runner: 1 implementation/check-crit16-runner-1792918592317-48948.log`.
2. `control_no_effect` still records — existing `test:variant-review` `probe-no-effect` case (asserts `status == 'control_no_effect'`; PASS recorded — `check crit2-variant-review: 0 implementation/check-crit2-variant-review-1792918618955-56172.log`) + `run.js` `disconnected` before/after comparisons; `not_visible` — `motion-probe-visibility.test.ts` asserts `never-panel` status. Commands: `bun run test:variant-review` and `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts`. Size: minutes each. Rerun trigger: the controls/status path.
3. Hidden at click, visible after activation → measured + `visible` — `motion-probe-visibility.test.ts` case `a covered (hidden) tab is re-activated and measured visible`: open tab A, cover it with tab B (real `'hidden'` state observed), `ensureDocVisible` returns non-hidden and post-state `'visible'`; the record leg is criterion 1's run. Same file/command. Red evidence (recorded): `SyntaxError: Export named 'ensureDocVisible' not found` — `check crit2345-visibility: 1 implementation/check-crit2345-visibility-1792918527012-48796.log`.
4. Still hidden after activation → `unknown`/`document_hidden` + `loads` unknowns with reasons, never `not_visible` — same file, `runMotionProbe` with `read_state` forced `'hidden'` (the design-sanctioned seam), real browser + real fixture. Red evidence: same missing export as criterion 3 (`runMotionProbe` takes no `read_state` yet).
5. Review text judges `document_hidden` as coverage gap, never P1/repair/pass-evidence — proof is direct review of the changed instruction in `rendered-variant-review.md` (B's check.review read of the Step 2 bullet: it names the hidden-document unknown as a harness coverage gap, never P1, never design repair, never pass evidence, with a visible-tab re-measure `next_action`). A mechanical prose-wording test was rejected at review (check.review F1) as non-functional evidence and removed. Agent compliance with the prose is unproven (no model run) — stated in the report.
6. Existing fixture pages keep statuses — criterion 1's run covers all four existing pages plus `fade` (Playwright observations compared item-by-item); all four existing pages compared clean in the red run, `never-panel` fields compared clean. Same command, minutes.

Tests committed on the leaf branch as `64f7f60fd` (red), ahead of product code.

Docs affected: `subroutines/phases/rendered-variant-review.md` (one judgment bullet); no other agent or human doc — `motion-probe.mjs`'s own docstring header gains one line on `document_hidden`.

## Notes

- No credential/env requirements (`akrogon status` shows no `Missing:` lines).
- Brief vs design: no conflict found.
- Open limitation kept: compliance with the new review prose is unverifiable without a paid model run; deferred per design.
- Restart boundary (browser-heavy checks): each `run-check` is self-contained; a killed run re-runs cleanly (scratch in `os.tmpdir()`).
