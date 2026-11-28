# Implementation report: shell-stall-notice

Serial-solo run (one unit in one wave; `implement: subagents` config, single-unit wave rule). A implemented directly, no workers, no reservations.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-core.ts` — new `BackgroundTaskSnapshot` type (`id`, `type`, `status`, `description?`) replacing the four repeated `{id?; type?; status?}` literals on `SuspendedStop`, `PendingSkillStop` and `AgentStopInput`; `PendingSkillStop` gains `handed_back?: boolean` (D2, D3).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `holdPendingStop` fields Pick gains `handed_back`; new `queueShellStallNotice(dispatch, conditions, tasks)` building the `shell <id> (<description>)` line and dedup key on top of `queueSuspensionNotice` (D1, D4).
- `.claude/hooks/infrastructure/hook-state.ts` — exports `BackgroundTaskSnapshot` and `queueShellStallNotice`.
- `.claude/hooks/posttool/subagentstop-skill.ts` — `backgroundTasksOf` keeps `description`; `holdPendingStop` call freezes `handed_back: recorded.handback !== null`; new notice branch in the suspended path gated on `recorded.handback !== null`, outside the child re-judge gate; header comment updated (D1, D2, D3).
- `.claude/hooks/posttool/posttool-skill.ts` — same branch in the early-stop drain, gated on `held.handed_back === true` and the drain-computed `conditions` (superseded held stops stay silent) (D1, D2).
- `.claude/workflow/orchestrator/invoke-contract.md` — one clause documenting the handed-back shell notice on the existing queued-notice surface (plan doc line).
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — committed at planning: `order` replay option + 5 `shell-stall` tests (D6).

## Refresh

- Base `889c3e2cb7` → `ebf3f03b6c` (origin/main) at pass start; head `400500ffa6` → `cedcc10406`.
- Post-commit refresh: already up to date.

## Commands run (kept output)

- `akrogon run-check --name shell-stall-criteria -- bun test -t 'shell-stall' ./.claude/hooks/tests/fork-terminal-stop.test.ts`
  - `check shell-stall-criteria: 0` `check-shell-stall-criteria-1795472189647-64999.log` — 5/5 pass on head `1bf2e7ef54`. Proves criteria 1 (T-A live path, T-B drain, including id + description in the line and no stale notice after completion) and 2 (T-C live mid-run, T-D drain pre-handback and superseded).
  - Pre-implementation reds (planning): `check-shell-stall-criteria-1795471956679-3713486.log` (2 fail — notice path absent), `check-shell-stall-criteria-1795471904855-3577997.log` and `check-shell-stall-criteria-1795471945463-3703085.log` (temporary-edit reds for the drain conditions; edits reverted).
- `akrogon run-check --name fork-terminal-stop-file -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts`
  - First run `check fork-terminal-stop-file: 1` `check-fork-terminal-stop-file-1795472161298-4165068.log` — pre-existing `p12-missing-list` red (`Expected "suspended", Received "completed"`), no cause in the leaf diff (the diff touches notice queueing after the verdict; `evaluateAgentStopOnMap` untouched).
  - Retry `check fork-terminal-stop-file: 0` `check-fork-terminal-stop-file-1795472172705-8842.log` — green → check recorded **inconsistent**.
  - Rerun on committed head `check fork-terminal-stop-file: 0` `check-fork-terminal-stop-file-1795472211174-67423.log` — 30/30 pass.
- `bun run hooks:typecheck` — green (run twice, before and after edits).
- `akrogon verify` on committed head `1bf2e7ef54` — `verify leaf 1bf2e7ef54c0cb4560a40dcae6d4ca6e31493714: green` (checks: `cheap`; wall time ≈ 6 min).

## Base and head

- Base: `ebf3f03b6c` (origin/main). Committed head: `1bf2e7ef54`.
- Commits: `cedcc10406` tests-first (Test-Change trailer), `1bf2e7ef54` product + doc.

## Done-criteria linkage

- Criterion 1 (handed-back stop + running own shell → one notice naming id and description, from subagent stop and early-stop drain): T-A and T-B, green on head.
- Criterion 2 (stop before handback + running own shell → no notice): T-C and T-D, green on head.

## check.fix repair — F1 (2026-11-23)

- Finding (review-B.md): the drain's shell gate read `held.conditions`/`handed_back` without `stillLatest`, so a handed-back held stop superseded by a later `SubagentStart` queued the notice (B's red evidence: `check-review-b-superseded-shell-1795472391714-767620.log`, replay `[1,2,7,4,6]`).
- Test correction (A, exception: criterion case B handed over as missing): replay order `[1,2,4,6,7]` → `[1,2,7,4,6]` so the held stop freezes `handed_back: true`; shown red on the broken head — `check shell-stall-criteria: 1`, `check-shell-stall-criteria-1795472558312-1047724.log` (`no notice for a superseded held stop — Expected: false, Received: true`). Committed `159db321f0` (rebased; originally `ff76d0c3de`) with `Test-Change:` trailer.
- Product repair (delegated worker `shell-stall-notice-u1`, commit `ad113cd1cd` → cherry-picked `7aaf8a3cb9`): one line — `if (stillLatest === true && held.handed_back === true)` gates `queueShellStallNotice` in the drain. Worker proof `check-shell-stall-criteria-1795473027345-2304132.log` green in its worktree.
- Post-repair on rebased head `7aaf8a3cb9` (base `09f2d80419`): `check shell-stall-criteria: 0` `check-shell-stall-criteria-1795473055769-2342416.log` (5/5); `check fork-terminal-stop-file: 0` `check-fork-terminal-stop-file-1795473081359-2349236.log` (30/30); `akrogon verify` → `verify leaf 7aaf8a3cb9...: green` (cheap, `check-cheap-1795473110799-2434088.log`).
- Before/after commits: `159db321f0` test correction + `7aaf8a3cb9` fix.

## check.fix after red merge exit (2026-11-24)

- Rejected run `f566f3e1-be71-4d95-87f2-4fd8bc2d8dbd`: `bun run framework:verify` red — `c3-protections` (B repaired as test correction F2, commit `6e20f0c029`) and `p12-missing-list` (B judged main-caused: same-millisecond child resume dropped by the `beforeAt` filter in `evaluateAgentStopOnMap`, reproduced 1/20 on the merge base). Rejected base `09f2d80419d1aeaadcacd8564580c910320ebd3b`, rejected head `7aaf8a3cb98ec47ca5859038d40d0771f97a5786`. Recorded failing output: `check-verify-1795473620168-2782782.log` (full run) and `check-verify-1795473624672-2782782.log` (merge retry).
- Refresh rebased the leaf onto `e1782b2552` (`fix(hooks): re-judge a recorded stop by ledger order`), main's repair of the exact race B traced — the stop event now freezes its child cut. Resolved head `c2c4d71be9` (5 leaf commits replayed cleanly; `bun run hooks:typecheck` green).
- Reproducing command rerun on the rebased head: `akrogon run-check --name merge-red-repro -- bun test --timeout=30000 --isolate -t '^(c3-protections:|p12-missing-list:)' ./.claude/hooks/tests/crashed-child-stop.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` → `check merge-red-repro: 0`, `check-merge-red-repro-1795486212561-1878370.log` — both previously-red units pass.
- Proofs on `c2c4d71be9`: `check shell-stall-criteria: 0` `check-shell-stall-criteria-1795486218785-2267193.log` (5/5); `check fork-terminal-stop-file: 0` `check-fork-terminal-stop-file-1795486240213-2267878.log` (30/30); `check crashed-child-file: 0` `check-crashed-child-file-1795486240807-2298925.log` (9/9); `akrogon verify` → `verify leaf c2c4d71be9...: green`.
- B's recorded `failed`-stop instruction is superseded: the main repair it waited for landed in `e1782b2552` before this pass, and the reproducing command is green, so the pass returns to review per the merge-exit rule.

## Known limitations / unverified

- `p12-missing-list` flaked once (expected `suspended`, got `completed`) and passed on retry and on the full-file rerun — recorded `inconsistent`; no cause in this leaf's diff.
- Notice emission itself is drained by the existing `takeCompletionNotices`/prompt surfaces; this leaf only queues the line (existing surface, unchanged).
- The refusal of a handed-back stop on a running shell stays cut with Q1.2 (Off route), per the design exclusions.
