# Runner contract and fix scope

## Question

### Q1

Reshaped 2026-11-08 after the first merge (round 2). The four-directory plain `bun test` run in #577/#578 is red (7 blueprint asserts, 3 schema ENOENT errors). Every repo script runs these directories with `--isolate`, under which they pass. Two fixtures in that run rebind `CLAUDE_PROJECT_DIR` while `repo-paths` `detectRepoRoot` caches the first root it resolves until someone calls `resetRepoRootCache()`:

- `arch-discover-providers/test/pool-parity.test.ts` sets the env through `createTempProjectRoot` and its own `stage()`, and its `afterAll` only deletes the root: it never calls the helper's `cleanup()` (env restore) nor resets the cache.
- `write-satellite-content/test/prepare-briefs-live-plan.test.ts` and its helper `live-plan-run.ts` set the env, chdir and restore both in `finally`, but never reset the cache, so the cached root stays the deleted temp root.

Fixing pool-parity alone clears the 10 reported failures in the full run but exposes 3 batch-admission failures from the second producer (they were masked by the import errors). Resetting the cache only in the live-plan test file's `finally` does not clear its pair, because `live-plan-run.ts` rebinds the env in a second place. Which runner contract holds, and what changes?

- 1a Keep `--isolate`; fix both producers in test code: pool-parity calls `project.cleanup()` then `resetRepoRootCache()` in `afterAll`, and every env-rebinding site in the live-plan test and helper resets the cache after restoring.
- 1b Keep `--isolate`; change no code; correct the diagnosis and close the reports.
- 1c Support plain shared runs repo-wide: every fixture restores what it changes.
- 1d Keep `--isolate`; pool-parity calls `project.cleanup()` in `afterAll` (it is the only producer that never restores the env); and `repo-paths` keys its cached root to the current `CLAUDE_PROJECT_DIR` value, so a changed or restored env takes effect without a manual reset (`claudeDir` follows the same root; `setRepoRootOverride` keeps precedence until reset).

### Q2

#578 asks that `operator-invariants.ts` resolve its schema "against the repo root, not process CWD". The resolver already goes through `resolveRepoPathField`/`repoRoot()`. Change it?

- 2a Keep the resolver as is.
- 2b Anchor the schema read to the module's own directory (or load lazily).

### Carries

- Signposts (forks/signposts.md `## Taken`): 2a smallest change that removes the reported failure; 5a remove each failure class at its source inside the destination; 5b meta-checkers rejected; 6a no waiver flags; 3a free charting proofs only.
- Related: slots/map-merged.md (map evidence), learnings/history/2026-09-28-operator-photos-repo-root-cache.md and 2026-09-26-bun-test-shared-process-ordering.md.
- No operator corrections.

## Findings

Full notes: slots/map-merged.md, slots/runner-contract-merged.md (round 1), slots/runner-contract-r2-merged.md (round 2), rebuttals slots/runner-contract-rebuttal-B.md (folded into round 2) and slots/runner-contract-r2-rebuttal-B.md ("No disagreement").

- Research (better-than-training, 2026-11-08): `repo-paths/index.ts` `detectRepoRoot` returns any cached root and `claudeDir` its own cached dir without reading env; `temp-project-root.ts` `cleanup()` restores both env vars; pool-parity never calls it; `prepare-briefs-live-plan.test.ts` and `live-plan-run.ts` restore env and cwd but never refresh the cache; Bun docs (https://bun.com/docs/test/parallel) and an A probe: `--isolate` resets env per file; `bunfig.toml` `[test] isolate` is ignored on bun 1.4.4 (A,B).
- Measured, scratch worktrees at cbc1a8d3ba (free): four-dir plain run main 1281/13 fail/3 errors; pool-parity restore only 1303/4/0; 1d 1306/1/0 (A). Pairs: pool-parity+v2-resume main 20/1 -> 21/0; pool-parity+batch-admission main 18/1/1 error -> 29/0 (A,B); live-plan+batch-admission under 1d 13/0, under a test-file-only reset 2/1/1 error (A). B: pool-parity then batch-admission, writer-handoff-no-layout-key, rework-content-review and three v2 files under 1d 44/0; `repo-paths.test.ts` 7 pass, plus 3 temporary coherence/override tests 10/0. `repo-paths/scripts/verify-fixtures.ts` passes under 1d (A).
- Intake corrections (A,B): no chdir and no cwd-relative read; the schema resolver is repo-root anchored; the v2 target is `blueprint-unloadable`, not a resolved retired id; the reported command is ad hoc, not a configured check; `phase-close-order` tests live in `v2-close-order.test.ts`.
- Remaining four-dir fail `artifact-contracts` "write-network-link-plan copy is gone" is red on main under `--isolate` alone (git grep over tracked `issues/` history); unrelated, recorded only (A).

Drawing for 1d:

```text
before                              1d
detectRepoRoot()                    detectRepoRoot()
  cached? -> return cached            cached AND env == env at cache time?
  (env changed: ignored)                -> return cached
                                      else override? env? cwd? -> resolve, cache with env
claudeDir() -> own cache            claudeDir() -> from detectRepoRoot()
pool-parity afterAll: rm root       pool-parity afterAll: project.cleanup()
```

## Taken

A's picks under autopilot (not operator words), 2026-11-08: **1d 2a**. Decided by signpost 5a (remove each failure class at its source; reuse keyed to its inputs) and 2a (smallest change that removes the reported failure).

- Q1 1d: keep `--isolate` as the runner contract; pool-parity's `afterAll` calls its existing `project.cleanup()`; `repo-paths` reuses its cached root only while `CLAUDE_PROJECT_DIR` equals the value it was resolved under; `claudeDir()` derives from that selection; `setRepoRootOverride` keeps precedence until an explicit reset; the env/cwd checkout guard stays. Reason: two producers of one class, and per-site resets already missed a site. Rejected: 1a (per-site resets reopen the class), 1b (leaves two known producers), 1c (unbounded). Binding avoidance: done-criteria test `claudeDir` as the first read after an env restore and override precedence across env changes; stated limits: chdir-only roots and other root-derived module caches are not keyed. Consultant dissent: none.
- Q2 2a: keep the schema resolver. Rejected 2b: hides one symptom, leaves blueprint lookup on the wrong root, moves schema ownership. Consultant dissent: none.

- Correction at leaf review 2026-11-08 (B F15 in slots/leaf-review-B.md, adopted by A under autopilot): `detectRepoRoot` checks an explicit override before the cache, so a warmed cache never hides a newly bound override. The leaf design carries the corrected drawing.
