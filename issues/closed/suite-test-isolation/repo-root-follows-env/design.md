# Design: repo-root-follows-env

## Binding decisions, verbatim

### Runner contract and fix scope (issues/chart/suite-test-isolation/forks/runner-contract.md)

A's picks under autopilot (not operator words), 2026-11-08: **1d 2a**. Decided by signpost 5a (remove each failure class at its source; reuse keyed to its inputs) and 2a (smallest change that removes the reported failure).

- Q1 1d: keep `--isolate` as the runner contract; pool-parity's `afterAll` calls its existing `project.cleanup()`; `repo-paths` reuses its cached root only while `CLAUDE_PROJECT_DIR` equals the value it was resolved under; `claudeDir()` derives from that selection; `setRepoRootOverride` keeps precedence until an explicit reset; the env/cwd checkout guard stays. Reason: two producers of one class, and per-site resets already missed a site. Rejected: 1a (per-site resets reopen the class), 1b (leaves two known producers), 1c (unbounded). Binding avoidance: done-criteria test `claudeDir` as the first read after an env restore and override precedence across env changes; stated limits: chdir-only roots and other root-derived module caches are not keyed. Consultant dissent: none.
- Q2 2a: keep the schema resolver. Rejected 2b: hides one symptom, leaves blueprint lookup on the wrong root, moves schema ownership. Consultant dissent: none.

Chosen option's drawing (corrected at leaf review: override is checked before the cache, so a warmed cache never hides a newly bound override):

```text
before                              1d (A,B)
detectRepoRoot()                    detectRepoRoot()
  cached? -> return cached            explicit override bound? -> return override
  (env changed: ignored)              cached AND env == env at resolution? -> return cached
                                      otherwise -> existing env-with-guard, cwd walk-up,
                                                   module-dir resolution; cache the result
                                                   with the current env value
claudeDir() -> own cache            claudeDir() -> configured Claude dir under detectRepoRoot()
pool-parity afterAll: rm root       pool-parity afterAll: project.cleanup()
```

### Session signposts (issues/chart/suite-test-isolation/forks/signposts.md), A's picks under full autopilot

Applicable: 2a (smallest change that removes the reported failure), 5a (remove each failure class at its source inside the destination; recorded reuse keyed to its inputs), 6a (no waiver flags). Not applicable to this leaf: 1a, 3a (no paid or outside calls), 4a (no consumers affected), 7a (chart order).

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:

- Tests exist only as proofs of criteria 1-3 (new cases in the existing `.claude/hooks/tests/repo-paths.test.ts`, run by `hooks:selftest` under `--isolate`). (A,B) Criteria 4-5 are proven by these plain one-process `bun test` invocations over existing files, red at the base and green at the head, with output recorded in the implementation report; no new test file or runner is added for them:
  - Criterion 4: `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts ./.claude/skills/write-satellite-content/test/batch-admission.test.ts ./.claude/skills/write-satellite-content/test/writer-handoff-no-layout-key.test.ts ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts ./.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts ./.claude/workspaces/seo/satellite-network/test/v2-resume.test.ts` exits 0 with no "Unhandled error between tests".
  - Criterion 5: `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts ./.claude/skills/write-satellite-content/test/batch-admission.test.ts` exits 0 with no "Unhandled error between tests".
- Each new case is shown failing before the `repo-paths` change and passing after (bug fix: red first).
- No mocks of the filesystem or git: cases use temporary git-inited directories and real `git rev-parse`, as the existing cases do, and restore `process.env`, cwd and the cache in their own teardown.
- No machinery is built. No outside or model calls. No secrets.

## Leaf architecture

Owned surfaces:

- `.claude/skills/_shared/libraries/repo-paths/index.ts`: `detectRepoRoot`, `claudeDir`, the module cache variables, `resetRepoRootCache` (which still clears the override and the cache). `repoRoot`, `resolveInRepo`, `resolveInClaude`, `resolveRepoPathField` keep their signatures and route through `detectRepoRoot`/`claudeDir`.
- `.claude/skills/arch-discover-providers/test/pool-parity.test.ts`: its file-level `afterAll` calls `project.cleanup()`. Its `stage()` keeps setting the env per test; `cleanup()` restores the values captured when `createTempProjectRoot` ran, which is before any `stage()`.
- `.claude/hooks/tests/repo-paths.test.ts`: new cases for criteria 1-3.

State this change alters and who relies on it:

- The cached root now follows `CLAUDE_PROJECT_DIR`. Consumers: every caller of `repoRoot`/`claudeDir`/`resolveInRepo`/`resolveInClaude`/`resolveRepoPathField` (for example `operator-invariants.ts` `loadSchema`, blueprint resolution behind `validatePhaseSequence`). (A,B) For callers that keep `CLAUDE_PROJECT_DIR` unchanged and bind no new override, cached root selection remains unchanged. In-process env writers and deliberate root overrides are covered by the caller inventory below.
- In-process writers of `CLAUDE_PROJECT_DIR` outside tests (inspected at charting): `.claude/workflow/scripts/run-batch-lane-trace.ts`, `run-shape-inline-trace.ts`, `run-lookup-tools-proof.ts`, `run-extract-worker-reads-proof.ts` delete it at the top of `main` before any lookup; `run-residue-triage-proof.ts`, `check-apply-change-proof.ts` already reset the cache where they set it; `run-log-facts-proof.ts` sets it expecting it to take effect (it already throws the checkout guard cold at the base, so no new regression). Deliberate foreign reads use `setRepoRootOverride` (`phase-actor.ts` `withRepoRootOverride`, `run-unit-outcome-proof.ts`), which keeps precedence. Open for the plan: re-run this inventory at the leaf's base and confirm no caller relies on the old root surviving an env change.
- The checkout guard (env names a different git checkout than cwd) now also runs when the env changes after a root was cached; it is not weakened. Lesson `learnings/history/2026-10-10-env-cwd-guard-vs-in-process-pins.md`: fixture pins seat cwd, deliberate reads use the override.

Exclusions (unchanged by this leaf):

- `operator-invariants.ts` schema resolution (decision 2a).
- `prepare-briefs-live-plan.test.ts` and `live-plan-run.ts`: criterion 5 proves the keyed cache covers them without edits.
- `temp-project-root.ts` (no auto-registered teardown), `bunfig.toml` (its `[test] isolate` key is ignored by bun 1.4.4), package.json scripts (they already use `--isolate`).
- chdir-only root switches with no env change, and other root-derived module caches such as `.claude/hooks/infrastructure/paths.ts` `cachedWorkspace`: not keyed (stated limit).
- `artifact-contracts.test.ts` "write-network-link-plan copy is gone" (red on main under `--isolate` over tracked `issues/` history) and browser font-gate results: not this leaf's, and the leaf claims no whole-run result.
- Lesson `learnings/history/2026-09-28-operator-photos-repo-root-cache.md`: its line stays, because chdir-only switches still keep a stale root.

Dependencies: none.
