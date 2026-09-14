# Review A: locked-state-mutations

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: c2f1bd27bb8eb80ba4c51a2a30dcad544820d814
Debate: no — no positions/rebuttal artifacts expected or present.

## Verification evidence

- Write boundary: `grep -rn writeHookState .claude/hooks/infrastructure .claude/workflow/scripts` → only hook-state-core.ts:246 (recovery), :364 (definition), facade re-export. `withState` absent everywhere. Criterion 1 pass.
- `bun test --isolate` on the 7 named suites: 141 pass, 0 fail.
- `bun test` without `--isolate`: 3 failures (parallel-phase dispatch, satellite token gate, 1 error). Reproduced identically on a clean worktree at base e29d584 — pre-existing file-isolation issue, not introduced by this diff.
- `AKROGON_BASE=e29d584… bun run hooks:parity`: 13 pass, 0 fail.
- `AKROGON_BASE=e29d584… bun run contracts:verify`: ok, pre-existing warnings only.
- `bun run hooks:typecheck`: clean.
- Checksums: regenerated checksums.json differs from committed only in `_generated` timestamp — content matches committed bytes. Criterion 7 pass.
- AREA.md files in diff: none — path-existence check not applicable.

## Criteria check

1. Write boundary — pass (grep above).
2. Lost-update test — pass. Parent holds lock with foreign PID 999999, spawns pending + halt children, releases after ready markers + 1.5s hold (under 10s stale threshold, within 5s lock timeout). On pre-change code `preserveStrictOwnedState` keeps only `active_declared_output_windows` from disk, so the second `writeHookState` drops `pending_log_reads` — deterministic fail confirmed by code inspection.
3. Baseline decisions — pass. 9 cases (counts 4/5/6 × reported/in-flight/dead) recorded in report table and reproduced by new tests; all pass.
4. Renewal regression — pass. `commitPendingLogReadDeletions` deletes only when locked `read_id` + `set_at` match the observation; renewal rotates `read_id` via `crypto.randomUUID()` inside the strict mutation. Legacy entries (no `read_id`) still delete on `set_at` match — `undefined === undefined`. Control test deletes a genuinely dead entry.
5. Existing cases — pass under `--isolate`; report names the pre-existing non-isolated failure.
6. Blocking checks — pass.
7. Checksums — pass.

## Plan conformance

- D1–D8 all implemented as decided. `reconcilePendingLogReads` reads state once, scans windows once only when a log is missing, classifies via extracted `windowCoversPath` (shared with `matchDeclaredOutputWindow`, signature unchanged), commits via `commitPendingLogReadDeletions`, prunes expired windows in a second mutation under the same trigger as before.
- D5: checkpoint mutations under lock; state.md sync and git signals after mutation return; `approveCheckpoint` signals only when a gate was actually cleared; `resumeCheckpoint` re-checks `status === 'stopped'` inside the mutation and syncs only on resume.
- No nested mutations found. `pending-log-read.ts` message literals untouched. Owned-file list respected.

## Findings

### Nits

- N1 — `approveCheckpoint` calls `syncPendingCheckpointToStateMd(null)` unconditionally after the mutation, even when `cleared` is false (gate already gone). Realistic flows can't hit this (gate existence is checked before dispatch), and the sync is idempotent, so it's cosmetic ordering rather than wrong behavior.

### Fixes

None.

## Verdict

nits

## Merge rebase conflict (slot A, merge phase)

Rebase target: origin/main @ c9f6b5673ea0e4d4a39875eef4b59465b01dffb9. Rebase left unfinished in the worktree for B.

Conflicting files (UU):
- `.claude/hooks/infrastructure/hook-state-gates.ts` — import block: upstream removed `TIMING_DEFAULTS`/`getTiming` helper (now `gates.getTiming`); leaf added `mutateHookStateStrict`. Resolution: keep `import * as gates`, drop `TIMING_DEFAULTS`, keep `mutateHookStateStrict, readHookState` from hook-state-core. `PENDING_HALT_TTL_MS`/`PARALLEL_OVERRIDE_TTL_MS` should use `gates.getTiming` (upstream form).
- `.claude/hooks/infrastructure/hook-state.ts` — facade export line: upstream dropped `STATE_PATH`; leaf dropped `withState` and added `mutateHookStateStrict`. Resolution: `export { CACHE_TTL_MS, readHookState, writeHookState, mutateHookStateStrict, updateToolCallCount, resetState, invalidateCache, shouldEmitNotice, getNoticeStats } from './hook-state-core';`
- `.claude/hooks/checksums.json` — regenerate via `bun .claude/hooks/scripts/generate-checksums.ts` after code resolution (plan step 12: regenerate after rebase).

After resolution: rerun `bun test --isolate` on the 7 named suites, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:typecheck`, then regenerate checksums last.

## Merge rebase resolution (slot A)

`akrogon phase` requires a clean worktree, so A resolved the conflict to unblock the state move; B verifies the resolution as the repair diff.

- Rebased onto origin/main @ c9f6b5673; post-rebase head `6cab10f52`.
- hook-state-gates.ts: kept `import * as gates` + `mutateHookStateStrict, readHookState`; dropped `TIMING_DEFAULTS` (upstream now uses `gates.getTiming`).
- hook-state.ts facade: `CACHE_TTL_MS, readHookState, writeHookState, mutateHookStateStrict, updateToolCallCount, resetState, invalidateCache, shouldEmitNotice, getNoticeStats` — `withState` and `STATE_PATH` both dropped (upstream removed STATE_PATH).
- checksums.json: regenerated post-rebase, amended into the leaf commit.
- Post-rebase checks: `hooks:parity` 13 pass; `contracts:verify` ok (pre-existing warnings); `hooks:selftest` 1409 pass, 0 fail; `hooks:typecheck` fails at scan-skill-shape.ts:641,648 — reproduced at rebase target c9f6b5673, pre-existing on main, not a configured check.

## Re-check after check.fix (slot A, round 1)

Repair diff inspected: prior reviewed head c2f1bd27b → rebased head 6cab10f52 (baseline: rebase target c9f6b5673). The repair is the rebase resolution itself; B made no additional commits.

- Leaf diff vs new base: same 12 files, same changes as the reviewed diff — `read_id`, `commitPendingLogReadDeletions`, `windowCoversPath`, all strict mutations intact.
- Conflict resolution verified: hook-state-gates.ts uses `gates.getTiming` (upstream form) + `mutateHookStateStrict` import; facade drops both `withState` (leaf) and `STATE_PATH` (upstream); checksums regenerated post-rebase.
- Write boundary re-verified on rebased head: `writeHookState` only at hook-state-core.ts:235 (recovery), :353 (definition), facade re-export; `withState` absent.
- Checks on rebased head (run during merge): parity 13 pass, contracts ok, selftest 1409 pass 0 fail.
- Earlier findings confirmed: N1 unchanged (cosmetic). No defect introduced by the repair.

Verdict: nits.
