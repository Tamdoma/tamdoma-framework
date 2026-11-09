# Review A: repo-root-follows-env

Base `b3f6026bfe`, reviewed head `af46c54904`. Diff: 3 files, +128/−12.

## Plan and criteria conformance

- D1–D3 landed in `repo-paths/index.ts`: `cachedEnvKey` keys reuse to `CLAUDE_PROJECT_DIR`; override checked before cache (warmed cache no longer masks a bound override); `cachedClaudeDir` removed — no remaining references repo-wide; `claudeDir()` = `join(detectRepoRoot(), CLAUDE_REL)`; `resetRepoRootCache()` clears all three fields. Public signatures unchanged.
- D4 landed: `pool-parity.test.ts:43` `afterAll(() => project.cleanup())`; `rmSync` import still used by `stage()`.
- D5 caller inventory re-run at base held: `run-log-facts-proof.ts` already threw the checkout guard cold at base, so the keyed re-resolution changes no failure class; `verify-fixtures.ts` now re-resolves to its sandbox instead of silently keeping a stale root — its intent, and it stays green.
- D7 doc line accurate: only `.claude/skills/AREA.md:15` names repo-paths, as "the canonical path resolver" — true before and after. No AREA.md in the diff; no documented behavior changed.

## Criteria vs tests/proofs

- C1–C3 proven by the three `CODE_ENV_KEYED` cases (one process, real env rewrites, real `git rev-parse`, no mocks): warm→env-subdir→delete covers set/restore/delete and `claudeDir` first-read after change; override-across-env-changes plus post-reset env-decides covers C2; foreign-checkout re-resolution naming both paths covers C3. Red at base recorded (`check-crit{1,2,3}-*.log`), green on head (`check crit123-repo-paths-head: 0`, 10/10).
- C4 proven by the locked plain-run command: 10 fail + 3 ENOENT at base (`check-crit4-pool-parity-base-*.log`) → 44 pass, no unhandled errors, on head (`check crit4-pool-parity-head: 0`).
- C5 proven: ENOENT at base → 13 pass on head (`check crit5-live-plan-head: 0`); no edit to `prepare-briefs-live-plan.test.ts` or `live-plan-run.ts` (confirmed by diff).
- `Test-Change` trailers on `019496a72e` and `af46c54904` name the files, criteria and unchanged expectations; `akrogon verify` receipt green on `af46c54904`.
- Exclusions respected: no edits to `operator-invariants.ts`, `temp-project-root.ts`, `bunfig.toml`, package scripts; stated limits (chdir-only switches, `paths.ts` `cachedWorkspace`) preserved in plan/report.

## Findings

None at Fix level.

Nit (recorded for B's lesson pass if held): `detectRepoRoot` does not verify an env value's existence, so a deleted-but-unchanged env value keeps returning the stale root — the criterion-1 delete case works because `pool-parity`'s cleanup *changes* the variable before deleting the dir. Same-file env value + deleted dir is only reachable when the writer leaves `CLAUDE_PROJECT_DIR` pinned, which is exactly the class the leaf's `createTempProjectRoot` contract now prevents; a leftover pinned env to a deleted dir was also broken at base for any later resolver. Deferred: no reachable new defect; promotion needs a caller that legitimately reuses an unchanged env value after deleting the dir, which no inspected writer does.

## Verdict

ready
