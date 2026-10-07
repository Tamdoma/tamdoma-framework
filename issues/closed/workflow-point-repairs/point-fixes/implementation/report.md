# Implementation report: point-fixes

## Changed files and reasons

| File | Reason |
|---|---|
| `.claude/hooks/infrastructure/hook-state-checkpoint.ts` | #134: `advancePhase` cleared `active_skill` with `/active_skill:\s*\S*/`; `\s*` crossed the newline and ate `phase_entered_at:`'s key when the field was empty. Replaced with `upsertProgressionField(rewritten, 'active_skill', '')` (D1). |
| `.claude/hooks/validation/validate-handoff-schema.ts` | #173: `deliverable_dir` was compared raw against leading-slash canonicalized declared outputs. Canonicalized both operands with `normalizeRepoRelativePath` at the parity filter call site (D2). Provenance site already compared symmetrically. |
| `.claude/skills/_shared/scripts/batch-lane.ts` | #135: `sync` bound `path:`/`status:` only to column-0 `- unit_id:` items at exactly two-space indent; `compute-content-batch-assignments` manifests indent units under `units:`. Binding loop is now indent-aware: item anchor indent, deeper members bind, shallower non-member lines close; status rewrites keep indentation (D3). |
| `.claude/hooks/tests/hook-state.test.ts` | Criterion-1 proof: empty `active_skill:` + `phase_entered_at:` + `blueprint_bindings: {}`, two advances. |
| `.claude/hooks/tests/validate-handoff-schema.test.ts` | Criterion-2 proof: repo-relative `deliverable_dir` parity plus non-covering negative control. |
| `.claude/hooks/tests/batch-lane-fixtures.test.ts` | Criterion-3 proof: indented-manifest sync case plus column-0 control. |
| `.claude/hooks/tests/batch-assignment-staging.test.ts` | Criterion-4 proof: `preWriteValidation` on the three declared content-batch filenames (allowed) and the undeclared sibling (refused). The `validate-spec-path.ts` lanes themselves already landed on this branch in `1fd31c445`; no source change was needed (design-vs-HEAD drift, recorded in plan.md Implementation notes). |

## Done-criteria → evidence

1. #134: `bun test ./.claude/hooks/tests/hook-state.test.ts` — new case red at HEAD (`active_skill` became `"1750000000000"`), green after; 44 pass, 0 fail.
2. #173: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — new parity case red at HEAD (`output-parity-mismatch` on repo-relative dir), green after; 295 pass, 0 fail.
3. #135: `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` — new sync case red at HEAD (indented unit stayed `pending`), green after; 13 pass, 0 fail.
4. #144: `bun test ./.claude/hooks/tests/batch-assignment-staging.test.ts` — `preWriteValidation` assertions pass (fix already merged at `1fd31c445`); 11 pass, 0 fail. Sibling refusal verified through the real Write hook.

## Commands run

| Command | Result | Wall time |
|---|---|---|
| `bun run hooks:selftest` | 2225 pass, 0 fail (148 files) | 120.05s |
| `bun run hooks:parity` | 17 pass, 0 fail | 1.10s |
| `bun run contracts:verify` | `contracts: ok` (pre-existing warnings only: `test-audit-backlink-portfolio` malformed `outputs_written` notes) | seconds |
| `bun install` | 599 packages, clean worktree install | 0.44s |

`merge_checks` deferred to merge per protocol. `test_changed` (`hooks:parity` + `contracts:verify`) ran green in each worker worktree before cherry-pick and again on the lane.

## Mid-run repair

- First `hooks:selftest` run failed two `extract-worker-reads-proof.test.ts` cases with `SyntaxError: Missing 'default' export` for `js-yaml` inside a spawned proof CLI — environment, not code: the worktree had no `node_modules` and Bun resolved a cached `js-yaml@5.4.3` (lockfile wants 4.1.1). `bun install` restored material conditions; the same command then passed 2225/0. No base-run needed once the environment was correct.

## Base and head

- Base: `e715b9961b4aeefc8082370757541afa453219b7`
- Head: `097fff3c0` (`point-fixes` branch)
- Commits: `9b1a975b9` (U4 test proof), `e51b715a5` (U1), `0761ba167` (U2), `097fff3c0` (U3)

## Known limitations

- `batch-lane sync` summary counts any indented `status:` line, not only bound ones; no contract writer emits `status:` nested under other keys, so counts stay correct (worker-reported).
- U4 asserts through `preWriteValidation`; the Write-hook path resolution was already correct at HEAD, so this criterion could not fail-first — recorded as drift, not a defect.

## Unverified criteria

None.
