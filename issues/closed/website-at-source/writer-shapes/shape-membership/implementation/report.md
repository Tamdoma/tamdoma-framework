# Implementation report: shape-membership

## Branch

- Prior base/head at pass open: `373b2c3d55` / `c8f7fae21a` (rebased to `3761ce3f62` / `e376f71242` before units).
- Committed head for verification: `0b336b242b69adaaf6394e4c6aff72290f2c7e9f` on `3761ce3f62` (AKROGON_BASE).
- Refresh moved the branch: prior base `373b2c3d55` → new base `3761ce3f62`; no conflicts.

## Test commits (planning, before product code)

- `a59552469c` fixtures + `validateShapeMembership` + docs assertions + runner swap (`bun`) + `shape-membership-contract.test.ts`. Intended reds recorded:
  `check-composition-rules-red-1795503561507-3203463.log` (3 fixture FAILs on missing export + 2 docs FAILs),
  `check-shape-membership-test-red-1795503561604-3203799.log` (SyntaxError, export not found).
- `e376f71242`, `98bfa1d0c3` union-semantics case corrections (see below).

## Units (delegated, waves per plan)

- W1 U1 `837a3b6e42` → `3aa4fe8e3e`: `section-shape-contract.ts` exports `SHAPE_OPTIONAL_CATEGORIES`,
  `EntryShape`, `componentRequiresShape` (union of both retired copies' triggers, optional-category
  exemption); `.md` sibling documents it as the single declaration rule.
- W2 U2 `bcfddb1b68` → `d7fa762fb4`: `verify-mockup-fidelity.js` requires the shared function; local
  `requiresConsumesShape` + `SHAPE_OPTIONAL_CATEGORIES` deleted.
- W2 U3 `09fcccbf61` → `ceab1c5504`: `scan-section-shape-alignment.ts` gates on the shared function;
  `ComponentEntry` carries raw `source`/`contentArea`/`category`; retired copy renamed
  `componentShapeFindings` (the committed no-copy assertion forbids the old identifier).
- W2 U4 `482d3f9358` → `a17689d334`: `composition-validator.md` Gate 4.7 Component Shape Membership +
  contracts.md rule 17; both `HALT:` codes literal; deferral to the bindings check stated; own check,
  not inside `check-candidate-bindings.js`.
- W3 U5 `17a637637f` → `b7d47df1fa`: components `contracts.md` declares `["hero"]` on hero components;
  `whole-skill-default.md` hero declaration + `block_shapes` evidence (never a halt);
  `shape-merge.md` documents `block_shapes` output.
- W3 U6 `e45fe98001` → `713f3bc3de`: `canonical-sections/comp-section-note.md` (`section-intro`) and
  `comp-section-text-units.md` (`body-prose`) authored from Buffalo `location.json`/`industry.json`
  bindings; `component-construction.md` untouched (closed coverage-contract list, per criterion 4).

## Proof-command correction (plan.synthesis rule)

- Old: `test:composition-rules` = `node verify-composition-rules-fixtures.js`, `aggregation.test.ts` and
  `reader-consistency.test.ts` spawning `node`.
- New: `bun` in all three (`0b336b242` for reader-consistency).
- Reason: the verifier now requires `section-shape-contract.ts` for `componentRequiresShape`; `node`
  cannot `require` `.ts` (red: SyntaxError `Unexpected token 'export'` in
  `check-regression-hook-tests-1795504675568-3690981.log`; green under bun in
  `check-regression-hook-tests-2-1795504711219-4063005.log`).
- Guard: same fixtures run (`positive`, `shape-membership-*` cases executed and asserted); the docs
  assertions still fail on a missing `HALT:` line (deliberate break fails — the planning-era docs FAIL
  lines are that evidence).

## Worker union-case correction

`shape-membership-contract.test.ts` case table was corrected twice by A during planning: the union
rule makes `comp-section-*`/`comp-block-*` ids require declaration with no signal (the scanner copy
required prefix unconditionally), and only a signal-less `comp-hero*` id was insufficient under both
copies. Trailers cite both.

## Proofs (head `0b336b242`)

- `bun run test:composition-rules` → `[PASS] composition rules fixtures verified`
  (`check-criterion-composition-rules-1795504664789-3645553.log`), incl. `shape-membership-negative`
  (`COMPONENT_SHAPE_MISMATCH` on `comp-hero`), `-undeclared-negative`, `-positive`, and
  `docs: COMPONENT_SHAPE_UNDECLARED`/`COMPONENT_SHAPE_MISMATCH documented`.
- `bun test --isolate ./.claude/hooks/tests/shape-membership-contract.test.ts` → 6/6
  (`check-criterion-contract-test-1795504665274-3650234.log`): union cases, no second copy,
  `["hero"]` contract row, canonical sections, `block_shapes` evidence.
- `bun .claude/hooks/scripts/scan-section-shape-alignment.ts` → `COMPLIANT`
  (`check-criterion-sections-scan-1795504716679-4184583.log`).
- Regression: scan + fidelity-role-source + composition-spine + internal-gate-function +
  reader-consistency 151/151 (`check-regression-hook-tests-2-1795504711219-4063005.log`);
  aggregation 2/2 (`check-regression-aggregation-1795504676250-3761505.log`);
  `bun run hooks:typecheck` clean (`check-hooks-typecheck-1795504736637-4187740.log`).
- `akrogon verify` → `verify leaf 0b336b242b…: green` (cheap lane: typecheck, skills/lint/sections
  scans, fixture verifiers, ~unit minutes wall time).

## Criterion map

- Refuses undeclared `comp-hero` bound section, naming section+shape+component: fixture + validator
  prose + docs assertion. Before/after: no such check → `COMPONENT_SHAPE_MISMATCH` halt.
- Buffalo-shaped synthetic passes: `shape-membership-positive` + `["hero"]` contract + canonical files.
- One shared rule: contract export consumed by both scripts; copies deleted/renamed.
- No recorded map was edited (design A): fidelity replay map satisfies the union (verified);
  scanner map scope holds no `_component-map.json`; the doc-gate check has no CLI replay.

## Notes

- U3 worker ran `git stash` mid-verification (protocol violation); it popped immediately and the
  returned diff was inspected whole — only the intended 20-line scanner change, clean.
- No paid launches; all proofs local. `hooks:typecheck` ~27s; `akrogon verify` minutes-scale, green.

## Limitations

- Membership refusal is model-facing validator prose; its mechanical mirror is the fixture
  verifier, so a finalize run that never reaches the check is unobserved (recorded in plan.md).

## check.fix pass (2026-11-24)

Refresh: branch rebased to `9f4db67b9d`-era main tip; B's check.repair commits `f412cc9eec` (F4)
and `e8d5bc3caf` (F5) were on the lane; A's check.fix handles `Handed to A` items F1–F3.

Plan notes corrected in `plan.md` `## Implementation notes` (2026-11-24): D3 fixture-verifier-only
proof → real checker + boundary test; D2 membership semantics → bound-section-first diagnostics
and per-atom consuming-component checks.

### A's test commit `5afaa1699c` (red before product)

- `section-shape-membership-gate.test.ts` — CLI boundary over committed fixtures (missing script → red:
  `check-checkfix-tests-red-1795505587031-1175907.log`, 4 fail).
- `shape-membership-undeclared-negative` expectedHalt strengthened to the full diagnostic string
  (red: `COMPONENT_SHAPE_UNDECLARED: comp-hero` vs required `…//hero shape=hero component=comp-hero`).
- `shape-membership-atom-{negative,positive}` fixtures (red: old wrapper-check produced
  `shape=callout component=comp-section-content-body` instead of the atom `comp-block-callout-box`).

### Repair `cbaded4015` (delegated worker brief-7, unit commit `1e656f6e82`)

- New `check-section-shape-membership.js` (lib `shapeMembershipHalt` + CLI; dir walk, exits
  0/1/2). `validateShapeMembership` delegates to it — one implementation for gate and fixtures.
- Gate 4.7: section pass precedes map sweep; atom roles check the `atom` component; documents the
  runnable command beside Gates 12/13. Contracts rule 17 mirrors.
- Green: `check-checkfix-proof-*.log` (test:composition-rules PASS), `check-checkfix-gate-test-*.log`
  (10/10), `check-checkfix-regression-*.log` (153/153), `check-checkfix-sections-scan-*.log` (COMPLIANT).
- `akrogon verify` leaf `cbaded4015…`: green (receipt id recorded by the command).

## check.fix pass 2 (2026-11-24, B re-check F6 handed to A)

- B repaired F7 itself (`e63d9acae`: Gate 4.7 binds `<component_map>` to the resolved `component_map`
  handoff input). F6 handed to A.
- A's test commit `d5e3d95fb`: `section-shape-membership-gate.test.ts` now writes the real output
  layout (compositions under `custom/`/`templates/`, companion `_vocabulary-manifest.json` and
  `_navigation-spec.json` beside them) and adds the recorded `declared-surfaces/composer/output`
  directory case. Red on head before the fix: `check-f6-test-red-1795506280264-94636.log` —
  `TypeError: {} is not iterable`, 5/5 fail.
- Repair `19961bcb83` (delegated worker brief-8, unit commit `f31ed23417`): `compositionFiles`
  reads `custom/` and `templates/` only (mirrors `family-membership.ts` `loadCompositions`);
  Gate 4.7 `<compositions>` description updated.
- Green: `check-f6-proof-*.log` (5/5), `check-f6-rules-*.log` (composition-rules PASS),
  `check-f6-regression-*.log` (159/159). `akrogon verify` leaf `19961bcb83…`: green.
