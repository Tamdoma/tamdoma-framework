# Review A: overlay-contrast

Base: `bacdbf1eb5` (`origin/main` at implement). Reviewed head: `53f8f99a76` (verify receipt on `c50737b4f3`, identical tree).

## Diff read

4 files: `measure-text-contrast.ts` (+56 incl. committed self-test cases), `fixtures/text-contrast/overlay/dist/` (2 files), `text-contrast-measurement.md` (+3/-1).

- Collector: `LayerEvidence.position` from computed style; `ariaHidden` set on the element itself or any ancestor in the existing `parentElement` walk — matches D1 and the locked "element or an ancestor" scope.
- `resolveBackground` order: pseudo → opacity <1 → `aria-hidden: decorative unless reviewed` → walk (image/gradient → unresolved; `absolute|fixed|sticky` → `out-of-flow overlay` placed after the `alpha === 1` break). The opaque test runs before the positioned check, so an opaque positioned layer breaks as its own backing — the C-12 "inside the box" rule, geometry never consulted. Matches the locked design verbatim.
- No new report state; `Finding`/report schema, `collectRoutes`, `emitteSchemes` unchanged. `measured_elements` counts evidence elements, so unresolved overlay/aria-hidden elements stay counted.
- Subroutine doc: step 2 enumeration names both new reasons verbatim; the aria-hidden review outcome bullet matches the locked "records the text as decorative, or measures it with pixel evidence and records the result"; the never-a-measured-pass line added; G18 path and repairs-row line untouched.
- Test cases match by `excerpt` prefix and assert exact reason strings; `overlay-opaque-scores` locks the ordering (opaque absolute → zero findings; dim pair → `fail` at both viewports); `overlay-measured-count` locks 18 elements / 10 findings.

## Verification evidence

- Self-test on lane head `08121b6272`: all 22 `[PASS]` — `implementation/check-overlay-selftest-1793270650352-1698774.log`. Criteria 1–3 green.
- Doc grep on `c50737b4f3`: exit 0 — `implementation/check-doc-criterion-1793270654388-1700093.log`. Criterion 4 green.
- Red-first: `check-overlay-selftest-red-1793270283897-1468337.log` — headers scored `fail` ~1.09 at base (the #490 shape); span produced zero findings; `measured 18, findings 8`.
- Ordering violation demo (discarded edit): `check-overlay-violation-demo-1793270360038-1492048.log` — `overlay-opaque-scores`/`overlay-exit` red.
- `akrogon verify` green: `implementation/check-cheap-1793270686968-1708070.log`.
- `Test-Change` citations: `088f034a17` (test+fixture) and trailer-only `53f8f99a76` (implementation touch of the test-matched script). In order.

## Doc check

Changed behavior is in the owned subroutine doc and it is accurate. `test-verify/SKILL.md` line 330's one-line summary lists "image, opacity, and pseudo-element layers" as unresolved causes — accurate but now incomplete.

## Findings

### Nits

- **N1** — `test-verify/SKILL.md` line 330 enumeration omits the two new unresolved reasons. Concern: a reader scanning the summary could miss that overlay/aria-hidden produce `unresolved`. Deferred: it is a summary, not normative text, every claim in it stays true, and the authoritative detail lives in the subroutine it points to; plan named only the subroutine as the doc surface. Promoted to Fix if a consumer is shown to misread the gate because of it.

### Fixes

None.

## Verdict: ready
