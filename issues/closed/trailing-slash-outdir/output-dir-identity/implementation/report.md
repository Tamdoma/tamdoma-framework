# Implementation report: output-dir-identity

Serial-solo run (every planned wave holds one unit). Base `472a63ed` (= `AKROGON_BASE`, remote main tip); refresh on 2026-10-25 fetched `origin` and found the leaf branch already on that tip, no rebase moves. Head `4dbf4a2d`.

## Changed files

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — new `resolveOutputDir`/`normalizeOutputDirKey` (the one resolver); `requestIdFor` hashes the normalized string key; `resolveDeclaredPath` collapses repeated `/` before the exists-check; `unitPathOf` normalizes the unit path and the output_dir key before joining (leading-`/` key → repo-absolute spelling, `''`/relative → manifestDir); `evaluateUnits` log-output rebase uses the normalized key.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `resolveOutdir` delegates to `resolveOutputDir` (own rule deleted); `outdirRel` collapses a trailing `/` at the two derivation sites so `outdirRel + '/' + path` never emits `//`.
- `.claude/hooks/tests/output-dir-identity.test.ts` — criterion 2 fixture fix: the evaluator child loads the real manifest file so `requestIdFor` binds the fields `evaluateAttempt` recorded (a hand-built manifest object with reduced unit fields fingerprinted a different request, leaving every unit unfinished).
- `.claude/hooks/tests/unit-outcomes.test.ts`, `.claude/hooks/tests/output-dir-identity.test.ts` — planned proofs, committed red first (`658fba19f`).

Implementation notes landed in `plan.md`: local jq-equivalent key extraction inside `resolveOutputDir` (importing `jqTruthy`/`jqRender` from `batch-size-fit.ts` would close an import cycle), and the `outdirRel` collapse sites.

## Commands run

- `check c1-c2-c4-c6-cli: 1` — `implementation/check-c1-c2-c4-c6-cli-1792918557808-52124.log` — red proofs on the pre-fix head (`//` item paths, unresolved units).
- `check c3-c5-c6-reader: 1` — `implementation/check-c3-c5-c6-reader-1792918560748-52846.log` — red proofs (two request ids, `//` handoff unresolved, `resolveOutputDir` absent).
- `check criteria-all: 1` — `implementation/check-criteria-all-1792918624960-61435.log` — first green run red on the criterion-2 fixture cause above.
- `check criteria-all: 0` — `implementation/check-criteria-all-1792918650026-62593.log` — all 27 criterion tests green on the fix.
- `check batch-adjacent: 0` — `implementation/check-batch-adjacent-1792918665257-63222.log` — 135 tests across `batch-lane-fixtures`, `batch-lane-rewrite`, `unit-outcome-consumers`, `unit-outcome-spine`, `batch-scripts`, `batch-size-fit` green.
- `akrogon verify` — `verify leaf 4dbf4a2d465163cd47ba2206af40ae0bac1f8576: green`, receipt `implementation/check-cheap-1792918699862-67360.log`.

## Done-criterion proof results (head 4dbf4a2d)

1. Trailing-slash `output_dir` through `create`: no `//` in item paths or `deliverable_dir` — green, `output-dir-identity.test.ts` "trailing-slash output_dir".
2. Reader reports every unit `complete` after declared outputs + done log exist — green, "unit-outcome reader reports every unit complete" (dispositions `complete`×3, `unfinishedUnits` empty under both spellings).
3. Slash and no-slash spellings hash one request id; no-slash id equals its pre-fix value `sha256:6d9e…f7c0` — green, `unit-outcomes.test.ts` "one request id".
4. `rewrite` emits no `//` item paths and resolves `sibling_heroes` — green, "rewrite emits no // item paths".
5. A `//`-spelled pre-fix handoff reads its finished unit `complete` — green, "a handoff written with // unit paths".
6. Relative, empty and repo-absolute keys emit identical literal paths to the pre-fix rule — green, "unchanged resolution" CLI pin plus the `resolveOutputDir` contract test.

## Known limitations

- `check-gate-run-receipts.ts` keeps its own argument-taking `output_dir` join (D9, different signature, no `//` reachable). Unifying it was out of scope.
- Manifests written on the pre-fix head under a slash-spelled `output_dir` keep their old request id in already-written stores; their artifacts now resolve so units can re-complete under the normalized id. No criterion covers migrating stored ids.
- All commands sized seconds; no slow or paid runs. No refresh moved the branch.
