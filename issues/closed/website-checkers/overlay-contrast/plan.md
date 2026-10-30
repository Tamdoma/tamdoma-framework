# Plan: overlay-contrast

Slot A synthesis from `brief.md` and `design.md` (Q4 locked lines incl. Correction/Correction 2 and inside-note C-12). Criterion tests are committed red-first on the leaf branch (`1e087e141`); product code and the doc update remain for implementation.

## Read first

- `.claude/skills/test-verify/scripts/measure-text-contrast.ts` — collector (`collectPageEvidence`), resolver (`resolveBackground` → `evaluateElement`), `--self-test` block with the new `collector/overlay-*` cases already committed.
- `.claude/skills/test-verify/scripts/fixtures/text-contrast/overlay/dist/index.html` — committed fixture; 9 text elements map 1:1 to the criterion assertions (3 transparent positioned headers, 1 opaque absolute pass, 1 opaque absolute dim fail, 1 aria-hidden span, dark sibling + body + trailing-text controls).
- `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` — "Unresolved handling" section owned by criterion 4.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `DIST_ROOT_*` contract the self-test exercises.
- `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts` — report consumer checked under D5; no edit.
- `learnings/history/2026-10-24-test-change-trailer-single-line.md` — `Test-Change:` trailer format used on the test commit.

## Decisions

- D1 — Collector evidence: `LayerEvidence` gains `position: string` (computed, per ancestor layer); `ElementEvidence` gains `ariaHidden: boolean`, true when `aria-hidden="true"` sits on the element itself or any ancestor in the existing `parentElement` walk. No new report state; `Finding` and report schema unchanged.
- D2 — `resolveBackground` order, per locked design: (1) pseudo-element background → unresolved; (2) `opacity < 1` layer → unresolved; (3) `ariaHidden` → unresolved `aria-hidden: decorative unless reviewed`; (4) ancestor walk per layer: image/gradient → unresolved, parse + push color, then positioned (`absolute`/`fixed`/`sticky`) → `out-of-flow overlay`, then `alpha === 1` → break and composite. The positioned check runs after the layer's own opaque test, so a positioned box's own opaque background is its backing. "Inside the box" = layers between the text element and the positioned layer, positioned layer included; geometry is never consulted.
- D3 — Precedence consequence of D2's order: pseudo/opacity reasons win over `aria-hidden`; `aria-hidden` wins over walk-derived reasons (image/gradient, out-of-flow). An aria-hidden element inside a gradient box reports the aria-hidden reason — the actionable classification.
- D4 — Both new states count in `measured_elements` (they are findings, not skips); the walk never consults geometry; `collectRoutes` unchanged.
- D5 — `e2e.spec.ts` requires no change. The seeded declared-surfaces component library and fixture `src/` contain no `absolute`/`fixed`/`sticky` positioned element and no `aria-hidden` element carrying text (only a textless decorative span), so no built-page element gains or changes a finding state. Resolves the design's "Open for the plan".
- D6 — Criterion 1's "run exits 0" is proven by the existing `collector/unresolved-only` case (unresolved-only findings → exit 0), not by the overlay fixture: the overlay fixture deliberately carries the criterion-2 fail pair, so its run asserts exit 1 + verdict `fail`. Exit code is `verdict === 'fail'` driven; traced — no decision here can reachably break it.

## Interfaces

- `LayerEvidence.position`, `ElementEvidence.ariaHidden` — internal in-page evidence only.
- `resolveBackground(evidence): { color?: Rgba; reason?: string }` — signature unchanged; two new `reason` strings only.
- `Finding.state` vocabulary unchanged (`fail` | `unresolved`).

## Checklist — one wave, two units

Tests are already committed (`1e087e141`), red-first.

- **U1** — `.claude/skills/test-verify/scripts/measure-text-contrast.ts`: add `position` to the layer push and `ariaHidden` detection in the ancestor walk; apply the D2 order in `resolveBackground`. Owns: the script.
- **U2** — `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md`: Unresolved handling names `out-of-flow overlay` and `aria-hidden: decorative unless reviewed`, gains the aria-hidden review outcome (record the text as decorative, or measure it with pixel evidence and record the result), and states unresolved is never a measured pass. Owns: the subroutine doc.

U1 and U2 share wave 1: disjoint owned paths, no shared test resource, no dependency.

Doc checklist: agent doc `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` (U2) only; `test-verify` SKILL.md delegates unresolved review to this subroutine and needs no line. No human doc affected.

## Criteria → proof

Runner: `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test` (exists at AKROGON_BASE; runs the real pipeline in headless Chromium over loopback). All proofs recorded through `akrogon run-check`.

| # | Criterion | Test / command | Observes | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Transparent `absolute` header text → `unresolved` "out-of-flow overlay" at 360+1440; run exit 0 on unresolved-only; `fail` at base | `collector/overlay-out-of-flow` + `collector/unresolved-only` | Report findings' `state`/`reason`/`viewport` from the real collector over served fixture; exit code | minutes | any change to collector, resolver, or overlay fixture |
| 2 | Same for `fixed`/`sticky`; opaque absolute scores; dim pair on it fails; `aria-hidden` → `unresolved` aria reason; all count in `measured_elements` | `collector/overlay-out-of-flow`, `collector/overlay-opaque-scores`, `collector/overlay-aria-hidden`, `collector/overlay-measured-count`, `collector/overlay-exit` | Same report boundary: per-element state/reason/ratio/viewport, `measured_elements` = 18, `findings` = 10, exit 1 | minutes | same |
| 3 | Existing self-test cases keep states and verdicts | All pre-existing `expectCase`s in the same command | Same | minutes | same |
| 4 | Subroutine doc names both reasons, aria-hidden review outcome, unresolved-never-pass | `grep` of committed `text-contrast-measurement.md` for both reason strings and the never-pass line | Doc text | seconds | doc or reason-string change |

### Checked conditions and violation evidence

- C1/C2, out-of-flow branch missing (no `position` recorded): `collector/overlay-out-of-flow` red at base — headers scored `fail` ~1.09 against the light body. Log: `implementation/check-overlay-selftest-red-1793270283897-1468337.log`.
- C2, ordering violation (positioned check before the layer's own opaque test — opaque positioned boxes wrongly unresolved): demonstrated red by temporary edit, discarded before implementation — `collector/overlay-opaque-scores` FAIL with "Opaque absolute header copy" reported `out-of-flow overlay`; `collector/overlay-exit` FAIL (exit 0). Log: `implementation/check-overlay-violation-demo-1793270360038-1492048.log`.
- C2, `aria-hidden` branch missing: `collector/overlay-aria-hidden` red at base — span produced zero findings. Log: `implementation/check-overlay-selftest-red-1793270283897-1468337.log`.
- C2, elements dropped from `measured_elements` instead of reported: `collector/overlay-measured-count` red at base (`measured 18, findings 8`; expects `findings 10`). Log: `implementation/check-overlay-selftest-red-1793270283897-1468337.log`.
- C2, geometry-based overlay detection: cannot reachably occur — the walk consumes only ancestor `LayerEvidence`, which carries no geometry; per D2, traced.
- C1 exit-0-on-unresolved: no added decision reaches the exit path; traced (exit is `verdict === 'fail'` driven). `collector/unresolved-only` proves the state end-to-end.
- C3: every pre-existing `expectCase` shows `[PASS]` in the red log above — states and verdicts intact at the commit that adds only tests.

## Notes for review

- D6 records the read of criterion 1's exit-0 wording; the semantic (unresolved never fails a run) is proven by `unresolved-only` and by D4's no-new-state rule.
- Brief vs design: no conflicts found; Q6's five-leaf shape is informational here.
- Env: `akrogon status` shows no `Missing:` vars; `env_names` is empty. No blockers.
