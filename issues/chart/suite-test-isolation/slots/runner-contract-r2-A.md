# Fork notes A: runner-contract round 2 (Q1 reshaped)

Written before reading runner-contract-r2-B.md.

## Pick 1d

- Reason: the failure class is "a fixture changes `CLAUDE_PROJECT_DIR` and the cached root does not follow". Keying the cache to the env value removes it for every fixture that restores its env, with no per-site reset to forget. Signpost 5a names this shape ("recorded reuse keyed to its inputs"); the 2026-09-28 lesson's Learning names it as the alternative to per-site resets. Pool-parity still needs its `cleanup()` because it is the one producer that never restores the env, which no cache can fix.
- Cost: a shared-library change on the production path; one string compare per root lookup; the env/cwd checkout guard (two `git rev-parse` spawns) reruns on each env change, which only happens in tests and proof scripts.

## Rejected

- 1a: per-site resets already missed a site once in this chart (A measured: reset in the live-plan test's `finally` alone left the live-plan + batch-admission pair red, 2 pass 1 fail 1 error, because `live-plan-run.ts` rebinds env too). Every new fixture can repeat the miss.
- 1b: leaves two known producers; the next plain run re-files.
- 1c: unbounded (236 helper users).

## Evidence

- Measured 2026-11-08, scratch worktrees at cbc1a8d3ba, bun 1.4.4:
  - main: four-dir plain run 1281 pass / 13 fail / 3 errors.
  - pool-parity `cleanup()`+reset only: 1303 / 4 fail / 0 errors (7 blueprint and 3 ENOENT gone; 3 batch-admission fails exposed from prepare-briefs-live-plan; 1 artifact-contracts).
  - 1d edit (pool-parity `cleanup()` + cache keyed to `CLAUDE_PROJECT_DIR`, `claudeDir` routed through `detectRepoRoot`): 1306 / 1 fail / 0 errors; live-plan + batch-admission pair 13 / 0; `repo-paths/scripts/verify-fixtures.ts` passes.
  - Remaining fail `artifact-contracts` "write-network-link-plan copy is gone": red on main under `--isolate` alone (git grep hits tracked `issues/` history). Unrelated, recorded only.
- Better-than-training: `repo-paths/index.ts` `detectRepoRoot` early-returns any cached root; `resetRepoRootCache` also clears the override; in-process env writers in `.claude/workflow/scripts/` either scrub env at the top of `main` (before any lookup) or set it expecting it to take effect (`run-log-facts-proof.ts` comment "Pin the repo root to the consumer before any log-facts read").

## Pitfalls and what removes them

- A caller relying on the cache NOT following env: none found among in-process writers (they scrub before lookup or want the pin). The leaf's design names this check for the plan, and merge verify runs every suite.
- `setRepoRootOverride` must keep precedence after an env change: override is consulted first on every miss; done-criterion covers it.
- chdir-only fixtures (no env) still keep a stale cwd-derived root: stated limit; the 2026-09-28 lesson line stays.
- Other module-level caches derived from the root (for example `paths.ts` `cachedWorkspace`) are not keyed: stated limit, out of scope.
- Claiming whole-run green: criteria name the producer/victim pairs and the reported 10 failures, never the four-dir total.

## Unasked

- One leaf or two (pool-parity restore vs keyed cache)? Independently checkable, same destination. One leaf: each merge verify costs 30-60 min and the changes are a few lines.
