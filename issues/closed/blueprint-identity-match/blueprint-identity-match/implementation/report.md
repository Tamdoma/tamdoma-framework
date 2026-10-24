# Implementation report: blueprint-identity-match

## Summary

`sameBlueprintIdentity` and `blueprintFileKey` moved verbatim from `validate-handoff-schema.ts` to `blueprint-resolution.ts` next to `resolveBlueprint` (rule exported, helper private). The three divergent comparisons now call it: `blueprintMismatch` in `posttool-core.ts`, `resolveHandoffPhaseDetailed` in `handoff-route.ts`, and `resolveDraftBlueprintContext` in `handoff-resolver.ts` (whose `blueprintNamesMatch` was deleted). All error texts unchanged.

## Refresh

- Prior base `6a8e5a85b`, prior head `741ab76f5` → new base `4a579e31b` (`origin/main`), rebased test commit `84abe3eea`; product commit `7c56ff0d0`. No conflicts.

## Changed files

- `.claude/hooks/infrastructure/blueprint-resolution.ts` — gained the moved rule + helper; `resolveRepoPathField` added to the `./paths` import (no cycle: `paths.ts` re-exports `repo-paths/index.ts`, which imports only `child_process`/`fs`/`path`).
- `.claude/hooks/validation/validate-handoff-schema.ts` — local copies deleted; imports `sameBlueprintIdentity`; unused `resolveBlueprint` import removed.
- `.claude/hooks/posttool/posttool-core.ts` — `blueprintMismatch` calls the rule (message text unchanged).
- `.claude/hooks/infrastructure/handoff-route.ts` — strict `!==` replaced by the rule.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `blueprintNamesMatch` deleted; `resolveDraftBlueprintContext` calls the rule.
- `.claude/hooks/tests/dispatch-outcome.test.ts` — new `completeDispatch` case (Test-Change trailers on both commits).
- `.claude/hooks/tests/handoff-route.test.ts` — new `blueprint identity at the route check` describe (Test-Change trailers).
- `.claude/hooks/tests/handoff-resolver.test.ts` — new `draft` cases under project-binding (Test-Change trailer on `741ab76f5`→`84abe3eea`).

## Tests written during implement (corrections to planned tests)

Two corrections under the exception rule, cited in commit `7c56ff0d0` `Test-Change` trailers:

- `dispatch-outcome.test.ts`: the unit artifact must be repo-relative in `manifest.units[].path` and log `units[].outputs` (deliverable verifier resolves `resolveRepoRelativePath`, which treats `$TMPDIR` absolutes as repo-relative) while `work.items[].path` must be absolute (unit-outcomes rebases relative paths under `output_dir`). Fixture corrected; behavior unchanged.
- `handoff-route.test.ts`: `readEffectivePhases({repoRoot})` binds the root only inside its read and resets the cache on exit, so `resolveBlueprint` inside `sameBlueprintIdentity` never sees `DUP_OPTS`. Cases rebound to the real ambient-root `fixture-extension-proof` blueprint. Behavior unchanged.

## Proof results (head `7c56ff0d0`, base `4a579e31b`)

- DC1 `bun test ./.claude/hooks/tests/dispatch-outcome.test.ts` → `check dc1-posttool-qualified-vs-bare: 0` (21 pass), log `implementation/check-dc1-posttool-qualified-vs-bare-1792696953391-2652760.log`. New case: qualified `global/test-bp` handoff vs bare `test-bp` state → state advances `phase-a`→`phase-b`, no `PROGRESSION_BLOCKED`, `unit-outcomes.json` records `u1` complete. Was red on main with the exact #357 verdict.
- DC2 route: `bun test ./.claude/hooks/tests/handoff-route.test.ts` → `check dc2-handoff-route-identity: 0` (19 pass), log `implementation/check-dc2-handoff-route-identity-1792697020141-2685549.log`. Qualified/bare/repo-path equivalent pairs resolve; unresolvable name stays `blueprint-mismatch`.
- DC2 resolver: `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` → `check dc2-resolver-identity: 0` (113 pass), log `implementation/check-dc2-resolver-identity-1792696957456-2658270.log`. Qualified request vs bare state and repo-path request vs qualified state resolve; unresolvable request still throws `Handoff blueprint mismatch`.
- DC3 validator: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → `check dc3-validator-identity-guards: 0` (289 pass), log `implementation/check-dc3-validator-identity-guards-1792697029645-2688872.log`.
- DC3 posttool/refusal: `bun test ./.claude/hooks/tests/verification-gates.test.ts` → `check dc3-verification-gates: 0` (36 pass), log `implementation/check-dc3-verification-gates-1792697032821-2698961.log`; `bun test ./.claude/hooks/tests/batch-scripts.test.ts` → `check dc3-batch-scripts: 0` (45 pass), log `implementation/check-dc3-batch-scripts-1792697072971-2735492.log`. Different resolvable names and unresolvable values still refuse at every site.
- DC4: `bun run hooks:typecheck` clean; `grep -rn 'blueprintNamesMatch\|blueprintFileKey' .claude/hooks --include='*.ts'` outside tests returns only `blueprint-resolution.ts`. Every handoff-vs-workspace identity comparison now routes through `sameBlueprintIdentity`.
- Touch-adjacent suite: `bun test ./.claude/hooks/tests/posttool-progression.test.ts ./.claude/hooks/tests/posttool-skill.test.ts` → `check dc4-posttool-suites: 0` (31 pass), log `implementation/check-dc4-posttool-suites-1792697056431-2722208.log`.
- `akrogon verify` on head `7c56ff0d0` → `verify leaf 7c56ff0d03441111a2ffb6640fa895563a167344: green` (cheap check log `implementation/check-cheap-1792697122434-2760394.log`).

One filtered run (`bun test batch-scripts.test.ts -t "spawned validator honors"`) failed because the filter skipped the fixture-producing earlier test (`check dc3-batch-scripts-foreign-spec: 1`, log `implementation/check-dc3-batch-scripts-foreign-spec-1792697060189-2728893.log`); the unfiltered file is green above.

## 2026-10-22 check.fix (slot A)

Review found one defect (F1, agreed by both seats): stored `handoff.blueprint` text was compared strictly against the state-resolved name in `latestCompletedPhaseRecord`, `deleteBlueprintPhaseRecords`, the `reconcileChecked` unfinished-record filter, and `latestCompletedPhaseDispatch`, so qualified-name dispatch records went stale once criterion 1 let them complete. B repaired the product comparisons in `05bfbd10f` (rebased `5d5614612`) and handed A one item: correct B's reproduction-test expectation that a `.spec/` log reaches HEAD.

- Repair: `.claude/hooks/tests/checkpoint-skip.test.ts`, commit `2f2e6f025` — the `committed: 0` probe contradicted `step-baseline.ts` `BLOCKLIST_PATTERNS` (`.spec/` outputs are never committed; `resolveStepOutputs` never includes `log_path`); renamed to `log_uncommitted` asserting exit != 0. `Test-Change` trailer cites the blocklist contract. No product change.
- Refresh: prior base `4a579e31b`, prior head `7c56ff0d0` → after B's repair and this commit, rebased onto `origin/main` `f3beea6df`; prior reviewed base/head `4a579e31b`/`7c56ff0d0`, handed-off base/head `f3beea6df`/`2f2e6f025`.
- Proofs on `2f2e6f025`: `bun test ./.claude/hooks/tests/checkpoint-skip.test.ts` → `check checkfix-f1-checkpoint-skip-final: 0` (9 pass), log `implementation/check-checkfix-f1-checkpoint-skip-final-1792697791317-502245.log` — `latest` finds the qualified record, `reconcileChecked` refuses on the simulated unfinished record, APPROVE advances `worker_gate`→`manual_gate`, and the record is retired. `akrogon verify` → `verify leaf 2f2e6f025f144dc6cc5d139f3d3f23215ab0c22a: green` (cheap log `implementation/check-cheap-1792697841295-507617.log`). B's final planned-proof suite ran on the repaired product unchanged by this pass (`implementation/check-repair-b-planned-proofs-final-1792697652753-4072619.log`).
- A's N1 (`residue-triage.ts` handoff-vs-handoff text compare) is not a Fix and was not addressed.

## Known limitations

- Same-source record-keeping `===`/`!==` blueprint comparisons in `hook-state-checkpoint.ts`, `walk-receipt.ts` and `residue-triage.ts` (record blueprint vs state/gate name) remain strict per the locked design's owned surface; noted in plan D11 for review.
- `unit-outcomes.json` records already persisted as `unresolved` from a previously blocked attempt persist per `attempt_id` idempotency; a rerun under a new attempt id refreshes them (plan D4). No completion rerun needed for new runs.
- No docs were affected (plan D10) and none were updated.

## Wall times

All listed commands ran in seconds except `akrogon verify` (~minutes; exact wall time in the verify receipt).
