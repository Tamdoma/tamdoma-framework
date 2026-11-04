# Review A: recorded-citation-refresh

Base: `ce0774c7fc`. Reviewed head: `6e5c22aff`.

## Verification evidence

- Diff inspected in full: `build-pools.ts` (+99/−19), five docs, two test files.
- `akrogon verify` receipt: `verify leaf 6e5c22aff784c2170cc525dc4d8b788f5d8c4f83: green` (from implementation).
- `check pool-parity-full: 0` (11/11, `implementation/check-pool-parity-full-1793658657598-1667833.log`); `check provider-discovery-full: 0` (99/99, `implementation/check-provider-discovery-full-1793658673142-1668273.log`).
- Manual probe of the recorded build against a malformed frozen `citations.json` (`{"citations": "not-an-array"}`): process threw `TypeError: frozen.body.citations.map is not a function` instead of a halt.
- Config-axis semantics verified against `network-plan.ts:541` (`CONFIG_HASH_MISMATCH` on drifted config with no cycles), `network-plan.ts:853` (`assertFitCurrent({configHash: seedHash})`) and `fitInput` (`dilutor-contract.ts` stamps `config_sha256` from live config bytes). The parity gate's `seedHash` expectation answers "is the artifact bound to what the plan checks against" — consistent; drift itself is the plan's `CONFIG_HASH_MISMATCH`, not artifact staleness.

## Findings

### F1 — recorded build crashes on a malformed frozen `citations.json` (Fix)

- Source: `citations.json` is a user-editable file (the runbook's "never hand-edit" exists because hand edits happen); an operator edit or a broken tool write that leaves the file parseable but shape-invalid (e.g. `citations` not an array, or `sources` missing/not an array).
- Defect: `runRecordedBuild` calls `readPoolFile` (parse only) then immediately `frozen.body.citations.map(...)` and later spreads `frozen.body.sources` — both before any `checkPoolFile` on the frozen body. Observed today: `TypeError: frozen.body.citations.map is not a function` thrown uncaught past `main`'s catch (it is not `HaltError` and not `HALT:`-prefixed), printing a traceback.
- Consequence: the recorded build reports an unexplained crash instead of `HALT: FROZEN_POOLS_INVALID` — the same file state on `--check` correctly halts via `checkPoolFile`, so build and check disagree on the same input, and the operator gets no actionable detail.
- Criterion/gap: criterion 2's contract (build appends to the frozen file) presumes the frozen file is validated data; every input failure in this script is a named halt — an uncaught TypeError is off-contract.
- Repair: `checkPoolFile(frozen, 'FROZEN_POOLS_INVALID')` (or `'POOLS_SCHEMA_INVALID'` per the build-mode convention used by `runRecordedBuild`'s later merged check — either is defensible; `FROZEN_POOLS_INVALID` matches the check mode's label for the same file) before the `.map`; the merged check then runs unchanged.

### Nits

- N1: `OK 1 files pass` on the recorded check is a slightly awkward reuse of the unplanned line, but the `OK <n> files pass` shape is what the docs name; no change needed.
- N2: a frozen `citations.json` containing case-duplicate URLs passes the recorded build silently when zero fresh URLs (dedupe Set tolerates it, early return before merge check); the next `--check` flags it. Deferred: unreachable as a write defect and already caught at the read boundary.

## Verdict

`fix` — one Fix (F1); Nits recorded.

Notes for the peer: proof commands ran as planned; the corrected `update-cycle-seed` test carries a `Test-Change` trailer and its green run postdates the change (`check pool-parity-full: 0`).
