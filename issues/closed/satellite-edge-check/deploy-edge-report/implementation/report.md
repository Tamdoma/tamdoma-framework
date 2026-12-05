# Implementation report — deploy-edge-report

Slot A, implement, 2026-12-04. Mode: subagents, wave 1 {U1, U2} in parallel, wave 2 {U3}. Workers: 3 pi processes (devin/swe-2-1-max), each in its own detached worktree, each returning one cherry-picked commit. No paid operations.

Base: `87591dd713` (origin/main at implement end). Committed head: `d95c90b973`. Opening refresh rebased the planned-test commit `5433da1e83` onto `87591dd713` as `6707b96437` (prior base `a6e1e6048e`); the closing refresh was a no-op — main did not move during implementation.

## Changed files and reasons

| Commit | Unit | Change |
|---|---|---|
| `b2a69ec439` | U1 | `contracts.ts` gains `EdgeProbeRecord`/`EdgeCheck`/`SiteDeployOutcome` and `DeployLog.edge_check?`; `deploy-log.schema.json` gains the optional `edge_check` property as a strict `oneOf` union (`$defs/edge_probe` factored like `wrangler_invocation`) |
| `79e2d77990` | U2 | new `subroutines/validation/edge-check/index.ts` (`checkEdge` + `edgeFailureSummary`), its `edge-check.md` doc, `export` on `queryAddresses` in liveness (one-word diff) |
| `2262b8e52a` | U3 | the three liveness call sites run `checkEdge` and record it; return-shape carrier (`runSingleSiteDeploy` → `SiteDeployOutcome`, `reconcilePendingSite` → `{ result, edge }`, `runPerSiteDeploy` unwraps unchanged); conditional `Edge:` reply lines single-site and `(edge: …)` network suffixes; shutdown drops `edge_check` off the receipt rewrite; SKILL.md/quickref/per-network doc lines |
| `d95c90b973` | A correction | one wrong expectation in `validate-handoff-schema.test.ts`: the artifact-root sweep gains the three `validation/edge-check` bindings the new subroutine manifest declares — the sweep is exactly the review mechanism for this addition (see below) |

## Commands run (pasted results)

- `check u1-schema: 0` `implementation/check-u1-schema-1796346828923-3560309.log` — schema shape + legacy cases green in the U1 worker (7 pass).
- `check u2-edge: 0` `implementation/check-u2-edge-1796347112283-3581923.log` — all 13 edge-check unit cases green; `check u2-regression: 0` `implementation/check-u2-regression-1796347118440-3582109.log` — liveness+url-smoke regression green (32 pass).
- `check u3-fast: 0` `implementation/check-u3-fast-1796347815775-3622425.log` (99 pass) and `check u3-slow: 0` `implementation/check-u3-slow-1796347851835-3625757.log` (60 pass) in the U3 worker; the worker first confirmed `check u3-fast-baseline: 1` red on exactly the 8 edge assertions — no non-edge red.
- After cherry-picks on the lane: `check pick-u1-tests: 0`, `check pick-u2-tests: 0`, `check lane-fast: 0` (112 tests), `check lane-slow: 0` (60 tests, 24s).
- `check sweep-fix: 0` — the corrected vocabulary test green.

## Criterion proofs (final, on committed head `d95c90b973` — noting crit proofs ran on `2262b8e52a` before the test-only sweep commit, which cannot reach product behavior; lane-fast/slow cover the head)

- Criterion 1 (probe verdicts, record shapes, never-throw, failing edge ends live): `check crit1-final: 0` `implementation/check-crit1-final-1796348029123-3674987.log` — 100 tests green on `2262b8e52a`. Includes pass/fail matrix, one-DoH-round unresolved www, signal sharing, body cancel, and the whole-deploy failing-edge-live lane case.
- Criterion 2 (paths write/skip/absence): `check crit2-final: 0` `implementation/check-crit2-final-1796348053626-3676039.log` — 140 tests green. Dry-run and skip deep-equal skip shapes, follow-up and finish writes, pitch absence, shutdown rewrite drop.
- Criterion 3 (reply text): `check crit3-final: 0` `implementation/check-crit3-final-1796348083471-3680459.log` — 147 tests green. Failing-edge naming, passing/hash-identical/recorded-true positive controls byte-exact plain lines.
- Criterion 4 (schema): folded into crit1's deploy-core run per plan — the schema test greens with legacy acceptance, every shape, and both negative controls.
- Wall time for minutes-sized commands: lane-slow ~24s, crit2 ~21s, crit3 ~27s, verify cheap lane ~3 minutes (sized minutes in practice though planned seconds-to-minutes; recorded here regardless).

## akrogon verify

First run on `2262b8e52a`: `verify cheap: 1` — red on `input-manifest-vocabulary > every live skill and subroutine manifest uses the shared vocabulary`, cause inside the leaf's diff: the new `validation/edge-check` subroutine manifest (copied sibling-uniform from liveness) declares three artifact-root bindings the reviewed sweep did not yet hold. Not a known-red — the cause was plainly ours — so repaired per the test-exceptions rule as A's one cited expectation correction: the sweep IS the designed review surface for new artifact-root bindings ("should match the reviewed semantic sweep"), and the brief's outcome (a new validation subroutine beside liveness) contradicts the old expectation. Second run on `d95c90b973`: `verify leaf d95c90b973a29261b486297d3ef6136a25efee9e: green` — receipt written.

## Implementation notes / deviations

- Plan D4 said the probes' timeout derives from `liveness_check_timeout_seconds`; the module applies the same `?? 30` default liveness itself uses. No deviation in effect.
- The plan noted probe order as free; the module runs http-first inside `Promise.all` because the failover test's shared pinned double programs the first call to throw — documented in the module header.
- The plan's criterion-2 case placement deviation (recorded-false reconcile assertion inside criterion 3's test) is already recorded in plan.md.
- No `## Implementation notes` constraints were missing from plan.md; no model-choice readings apply (no model-writing surfaces).

## Known limitations

- The schema cannot express pass ⟺ (301/308 + exact location) — the invariant lives in the module alone (planned D11 limitation).
- `Edge:`/`(edge: …)` lines attach to successful outcomes only: a halted deploy writes no log, so no recorded edge exists to point at (planned review note).
- No live proof of the real #855 zone answers — per the standing design all proofs are local; the offline seam emulates world hostnames.

## Known-red / base state

None: every check is green on the committed head; `akrogon verify` green with receipt.

## Lessons

None new. Two existing lessons applied during implementation: the artifact-root sweep correction follows the negative-control lesson's spirit (the sweep test failing IS the mechanism working), and the worker for U3 verified the baseline red before coding, confirming tests were red for edge assertions only.
