# Review A: comparison-log

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
Head: `528b07593` (`comparison-log: failed log on network halt`)
Debate: `no` — no positions/rebuttal artifacts, as expected.

## Scope

Diff: 2 files, +59/-4. `audit-core.ts` (wrapper split + `failNetworkComparison`) and `test/run-fixtures.ts` (two halt-log cases, full success-log assertion, `runLocalQaNetwork` suffix param). No `AREA.md` touched. Worktree clean at head.

## Criteria

- C1: `runNetworkComparison` is now a try-wrapper over `runNetworkComparisonStrict` (`audit-core.ts:595-604`), catching `AuditHalt` only and delegating to `failNetworkComparison` (`:660-667`), which writes `{status:'failed', mode:'network-comparison', audit_run_id, halt_code, error}` to `outputs.log_path` then `throw halt` — same keys as `failPerSite` (`:478`), mode swapped. Covers preflight, payload, QA and post-audit halts; non-halt errors propagate unlogged. Verified.
- C2: Success path byte-untouched (wrapper insertion only; strict body unchanged). Verified.
- C3: `run-fixtures.ts` adds `link-plan-halt` case (asserts `QA_BODY_LINK_PLAN_VIOLATION` rethrown and log fields) and `missing-inputs` case (`networkHandoff([], ...)`, `MISSING_INPUTS`, log shape); negative case is a full-object byte assertion on `network-canonical.log.json` inside `canonicalPathFieldCase`. Verified — no mocks, real fixture runs.
- C4: Rerun in worktree: `AKROGON_BASE=172cdc14... bun run test:audit-satellite-network` → exit 0, 118 PASS, both new cases PASS (`/tmp/review-A-suite.log`).
- C5: `AKROGON_BASE=... sh -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'` → exit 0; `contracts: ok` with only pre-existing `test-audit-backlink-portfolio` warnings unrelated to this diff (`/tmp/review-A-checks.log`).

## Docs / live surface

- SKILL.md "Final Step" prints `Log: [handoff.outputs.log_path]` — still accurate; the path now exists on halt too. `phases/network-comparison.md` lists `log_path` as an output and makes no halt-log claim. `docs/reference-index.md` has no audit entries. No documented behavior contradicted: no Fix.
- `verify-rendered-review.ts:154` calls `runNetworkComparison` and previously propagated the thrown `AuditHalt`; it still does, now with a log written at its configured `log_path` first. No caller relies on the absence of a log.
- `failureConfig` reads the config only when the file exists; for a missing `network_config_path` the halt flow is: `readConfig` throws `MISSING_INPUTS` → `failureConfig` returns `{}` → log written with `network` fallback. No crash path.

## Findings

### Nits

- N1: `failNetworkComparison`'s `audit_run_id` hash input (`sha256(stableJson({inputs, config}))`) deliberately differs from the success formula's input (`{payloads, config}`), so success and failure ids for the same handoff aren't comparable. Plan D3 sanctions this; noting only because a reader diffing the two log objects could wonder.
- N2: `phases/network-comparison.md` lists `INSUFFICIENT_SITES` and "strict pairwise failure" under "Halt Conditions", but the code returns `overall_status` skipped/blocked rather than throwing — pre-existing doc imprecision, untouched and outside this diff's scope.

## Verdict

`ready`

## Phase transition blocker

Verdict `ready` stands, but `akrogon phase comparison-log merge --slot A --verdict ready` aborts before the transition:

```text
ZodError: Invalid leaf depth: issues/closed/plain-fixes/chart/slots/leaf-draft/browser-jsconfig/state.yaml
```

`findLeaf` walks `issues/closed` via `allLeaves`/`leavesUnder`, and two abandoned draft leaves sit at depth 5 where `validateLeafDepth` allows 2-3:

- `issues/closed/plain-fixes/chart/slots/leaf-draft/browser-jsconfig/state.yaml` (phase `plan.synthesis`, slug `browser-jsconfig`)
- `issues/closed/plain-fixes/chart/slots/leaf-draft/unit-spec-yaml/state.yaml`

Operator action: move `issues/closed/plain-fixes/chart/slots/leaf-draft/` out of `issues/closed` (e.g. under `issues/parked/`, which is not depth-validated) or delete it, then rerun `akrogon phase comparison-log merge --slot A --verdict ready`.

## Retry note (re-prompt after B recorded `ready`)

Diff unchanged (`528b07593`, clean worktree); verdict `ready` stands. `akrogon phase comparison-log merge --slot A --verdict ready` retried and fails with the identical `ZodError: Invalid leaf depth` on `issues/closed/plain-fixes/chart/slots/leaf-draft/browser-jsconfig/state.yaml`. Slot B's verdict is already in `state.yaml`, so only A's transition is missing. Operator action unchanged: move or delete `issues/closed/plain-fixes/chart/slots/leaf-draft/`, then rerun the merge command above.

## Merge pass (slot A)

- Rebase: clean onto `origin/main` (`807730e90`), no conflict. Old base `172cdc14c`, reviewed head `528b07593`, resolved head `38e6e4cfb`.
- Checks (worktree, `AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891`):
  - `bun run hooks:parity` → 17 pass / 0 fail (`/tmp/merge-A-parity.log`)
  - `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings, unrelated) (`/tmp/merge-A-contracts.log`)
  - `test` / `test_changed` composite → exit 0 (`/tmp/merge-A-testchanged.log`)
  - `bun run hooks:selftest` → 1880 pass, 0 fail (`/tmp/merge-A-selftest.log`)
- Nits: N1/N2 are leaf-scoped observations, not reusable mechanisms — no learnings entry.
