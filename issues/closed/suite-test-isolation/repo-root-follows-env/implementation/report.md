# Implementation report: repo-root-follows-env

Slot A implement, delegated (2 workers, wave 1). Base `b3f6026bfe`, head `af46c54904`. Refresh: rebased `cbc1a8d3ba`→`b3f6026bfe` before wave 1 (one commit replayed, no conflicts).

## Changed files and reasons

- `4b3bfb81b`→replayed `019496a72e` `test(repo-root-follows-env): env-keyed cache criterion cases` — A's plan.synthesis test commit; `Test-Change` trailer carried.
- `7026909e28` `fix(repo-root-follows-env): key the cached repo root to CLAUDE_PROJECT_DIR` (worker u1, cherry-picked `ad839c48`) — `.claude/skills/_shared/libraries/repo-paths/index.ts`: `cachedEnvKey` keys the cache to `CLAUDE_PROJECT_DIR`; override checked first; `cachedClaudeDir` removed, `claudeDir()` derives from `detectRepoRoot()`. Criteria 1–3.
- `af46c54904` `fix(repo-root-follows-env): restore env in pool-parity teardown` (worker u2, cherry-picked `6d0ac43d`) — `pool-parity.test.ts` `afterAll` → `project.cleanup()`. Criterion 4.

## Proof results (committed head af46c54904)

| Criterion | Command (via `akrogon run-check`) | Result |
|---|---|---|
| 1–3 | `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts` | 10 pass 0 fail — `check crit123-repo-paths-head: 0 check-crit123-repo-paths-head-1794161976801-2346180.log` |
| 4 | plain `bun test` pool-parity + 6 victim files | 44 pass 0 fail, no unhandled errors, ~14 s — `check crit4-pool-parity-head: 0 check-crit4-pool-parity-head-1794161993471-2350351.log` (was 10 fail 3 ENOENT at base) |
| 5 | plain `bun test` prepare-briefs-live-plan + batch-admission | 13 pass 0 fail, ~3.5 s — `check crit5-live-plan-head: 0 check-crit5-live-plan-head-1794161999497-2373000.log` (was 1 fail 1 ENOENT at base) |

Supporting: `bun .claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts` exit 0 — `check verify-fixtures-head: 0 check-verify-fixtures-head-1794161976384-2346182.log`.

Base reds recorded at plan.synthesis: `check-crit1-env-keyed-1794161772770-2046789.log`, `check-crit2-override-1794161775510-2048716.log`, `check-crit3-foreign-1794161775510-2048717.log`, `check-crit4-pool-parity-base-1794161785734-2051362.log`, `check-crit5-live-plan-base-1794161790266-2059152.log`, `check-repo-paths-file-base-1794161795789-2063958.log`.

## Worker returns

- u1 (commit `ad839c48`, picked `7026909e28`): 10/10 repo-paths cases green, fixtures pass; no limitations.
- u2 (commit `6d0ac43d`, picked `af46c54904`): pool-parity 18/18 green under `--isolate`; `rmSync` import kept (still used by `stage()`); no limitations.

## Checks

`akrogon verify` on `af46c54904`: **green** (receipt `verify leaf af46c5490466ff261e82e39885f7e8a341a79f61: green`). Cheap checks ran on the fresh checkout as configured.

## Design/brief drift

None. `run-log-facts-proof.ts` noted in plan D5: it pins env to a foreign-checkout consumer; under the keyed cache the guard now throws on re-resolution where it already threw cold at base — same failure class, unchanged behavior for a run started cold.

## check.fix repair — F1 (criterion 2 missing case)

Review `review-B.md` F1: the override-persistence case ran `{ a, b: a, o }`, so `CLAUDE_PROJECT_DIR` never changed while the override was bound; an implementation losing the override only on an env change would still pass.

Repair commits (A-owned missing case, existing `CODE_ENV_KEYED`/`runScenario` machinery, no product change):

- `64464c54e` `test(repo-root-follows-env): override persistence across a real env transition` — distinct `a`/`b` tmpdirs; the child now also logs `afterB=` before the bind and `claudeDirAfterBack=` after the bound-side env change; asserts the override survives `a → b → a → b` and reset resolves `b`. `Test-Change` trailer cites check-issue F1 / brief criterion 2.

Evidence: red against a deliberate override-loss break in `index.ts` (uncommitted, reverted) — `check crit2-deliberate-break: 1 check-crit2-deliberate-break-1794162247367-2632080.log` (`afterOverrideEnv` returned `a` instead of the bound `o`). Green on repaired head — `check crit123-repo-paths-fix: 0 check-crit123-repo-paths-fix-1794162251570-2636573.log`, 10 pass 0 fail, 34 expect() calls.

Criterion proof reruns: criteria 1–3 proof rerun above on `64464c54e` (the changed file is the proof input); criteria 4–5 proof inputs unchanged since their green runs on `af46c54904` — kept. `akrogon verify` on `64464c54e`: green (receipt `verify leaf 64464c54e3ef000bc17bb35f04b30a69534ec30e: green`).

## Known limitations / unverified criteria

- Stated limits kept: chdir-only root switches and other root-derived caches (`paths.ts` `cachedWorkspace`) are not keyed; `--isolate` remains the runner contract; plain shared runs beyond the named commands are not claimed green.
- All 5 done-criteria proven green on head. No unverified criteria.
