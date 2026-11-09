# Territory map B: suite-test-isolation

Independent map. Intake and Taken signposts read. No other seat's map read. Baseline: `cbc1a8d3ba`, Bun `1.4.4`. Observations used a detached scratch worktree with frozen-lockfile installation. No tracked code changed.

## Observed territory

- **F1 — Runner contract:** All four named package scripts already use `bun test --isolate`, both at current HEAD and intake base `03d6c3fa`. `framework:verify` reaches them through core/rest-b/rest-d. `framework:verify:cheap` does not run those four suites. The reported four-directory command omits isolation and is not a package script or configured check.
- **F2 — Runtime contract:** Plain Bun tests share a global and module registry. `--isolate` creates fresh globals/modules, reruns preloads and restores env/CWD between files, inside the same process. It is not a separate process per file. [Primary Bun documentation](https://bun.com/docs/test/parallel).
- **F3 — Actual schema path:** `operator-invariants.ts` uses `defaultReadFile(schemaPath())`, which calls `resolveRepoPathField`. That resolves `.claude/...` through `repoRoot()`. This is already repo-root anchored, including on the intake base. `handoff-schema.ts` lives under `infrastructure/enforcement/rules/` and triggers the eager import.
- **F4 — Concrete leaking owner:** `arch-discover-providers/test/pool-parity.test.ts` creates a `createTempProjectRoot`, sets project/spec env and resets the repo-root cache. Its `afterAll` only removes `project.root`. It never calls the existing `project.cleanup()` that restores both env variables. Neither that file nor `createTempProjectRoot` calls `process.chdir`. `detectRepoRoot`/`claudeDir` also retain module caches until reset.
- **F5 — Current test locations:** There is no `phase-close-order.test.ts` at current HEAD or the intake base. The two operator-disposition tests are in `v2-close-order.test.ts` alongside the two batch-close tests.

## Commands and results

Commands below ran from the scratch checkout. Directory/file shorthand in this section denotes the literal paths shown here, not a new runner:

```text
P = ./.claude/skills/arch-discover-providers/test/
C = ./.claude/skills/write-satellite-content/test/
A = ./.claude/skills/arch-plan-satellite-network/test/
N = ./.claude/workspaces/seo/satellite-network/test/
```

- **F6 — Full reported command:** `bun test P C A N` → exit 1, **1282 pass, 12 fail, 3 errors**, 1294 tests/90 files, 284.38 s. All seven reported blueprint assertions failed. Three schema ENOENT blocks named the same deleted pool-parity root. Other assertion failures: artifact-contracts' tracked-history scan and a browser font check. Bun's failure total includes the import errors.
- **F7 — Minimal blueprint trigger:** `bun test P/pool-parity.test.ts N/v2-resume.test.ts` → exit 1, **20 pass, 1 fail**. Same command with `--isolate` → exit 0, **21 pass, 0 fail**.
- **F8 — Actual target:** An untracked copy of v2-resume with one diagnostic print, run after pool-parity, reported `kind: unresolved`, `reason: blueprint-unloadable`, blueprint `satellite-network-v2`, project env `/tmp/pool-parity-…`, CWD still the checkout. Copy removed after the probe.
- **F9 — Minimal schema trigger:** `bun test P/pool-parity.test.ts C/batch-admission.test.ts` → exit 1, **18 pass, 1 fail, 1 error**. Schema import fails before batch-admission's tests load. This error alone makes the invocation red.
- **F10 — CWD/env separation:** Two fresh `bun --eval` processes dynamically imported the absolute operator-invariants module. Changing CWD to an empty temp directory while pinning project env to the checkout succeeded, exit 0. Keeping CWD at the checkout while setting project env to an empty temp root produced the schema ENOENT, exit 1. Temp roots removed in `finally`.
- **F11 — All reported blueprint tests isolated:** `bun test --isolate N/v2-bindings.test.ts N/v2-close-order.test.ts N/v2-resume.test.ts` → exit 0, **10 pass, 0 fail**, including all seven reported assertions.
- **F12 — Full isolation limit:** `bun test --isolate P C A N` was stopped after an unrelated browser-font CDP timeout and a long browser fixture. It also reproduced the artifact-contracts failure: `git grep` scans tracked issue history containing the retired schema path. No complete isolated-suite result claimed. The two full probes overlapped, so browser results do not establish a new defect or its cause.

## Material forks

### K1 — Which command must pass?

- **O1 — Retain the existing isolated runner contract. Recommended smallest scope.** Correct the issues' command/diagnosis and assess the named failures with the existing package scripts. F7/F11 show isolation removes the reported blueprint failures. No new flag, waiver, wrapper or global Bun setting. Cost: plain shared invocations retain unsupported fixture interactions. F12 prevents claiming the entire supported suite is green.
- **O2 — Explicitly support plain shared execution too.** This is fixture-lifecycle work, not a phase-validator rewrite. Removes ad-hoc order sensitivity, but requires proving all affected files restore env, root caches and preload-owned state. Do not silently broaden this into a repo-wide fixture migration.

### K2 — If O2, where does the fix belong?

- **O3 — Repair pool-parity's ownership lifecycle first.** Use its existing cleanup and invalidate the repo/Claude-root caches when restoring the root. Prove F7/F9 shared pairs and the reported combined command. This targets the demonstrated producer of stale roots. Risk: restoring env alone leaves cached fixture paths; fixing this one owner may expose other owners.
- **O4 — Change shared root detection or the central fixture helper.** Wider effect on every caller, memoization, explicit `setRepoRootOverride` bindings and the env/CWD checkout guard. Not justified by current evidence. `resetRepoRootCache` also clears explicit overrides, so a blanket reset policy needs ownership analysis.

### K3 — Should schema lookup change separately?

- **O5 — Pin schema to module location or defer loading.** Could suppress this ENOENT, but leaves blueprint lookup at the wrong root. Module anchoring changes the current repo/`CLAUDE_PATH` ownership contract; deferral merely changes when the bad root is observed. No evidence yet for either product change.
- **O6 — Keep the existing schema resolver. Recommended.** Address the leaking fixture under O2, or retain isolation under O1. Do not catch ENOENT, add a fallback schema or weaken phase assertions.

## Inference and intake corrections

- **I1:** F4/F7/F8 establish a stale fixture-root path sufficient to explain v2-resume without corrupted blueprint bytes. No exact cross-file mutation of blueprint state was found. Extending this cause to all seven assertions remains inference, although F6/F11 fit it.
- **I2:** #578's direct-CWD explanation is wrong for the inspected code and base. F3/F10 distinguish it from the demonstrated project-env/cache leak. Its claim that pool-parity chdirs is also wrong. Import failure prevents file initialization rather than proving an assertion was interrupted mid-flight.
- **I3:** #577's claim that the retired phase resolves is contradicted by F8. It remains unresolved because the blueprint cannot load. Its claim that this command blocks configured verification confuses an ad-hoc command with F1's existing contract.

## Practitioner questions and lifetime pitfalls

- **Q1:** Is shared execution an intended supported contract, or is the existing isolated contract sufficient? Settle K1 before commissioning code changes. September's root-cache lesson favors fixture repair; October's multi-file-env lesson favors the authoritative isolated signal. Neither substitutes for that scope decision.
- **Q2:** Who owns each ambient root assignment through teardown, including cache invalidation? The preload creates one spec root at module evaluation and removes it in `afterAll`; shared-mode support must inspect that lifecycle too. Preserve nested root restorations and explicit override behavior.
- **Q3:** What is sufficient proof? Pair the offending producer with each victim, then run the named scripts. Separate schema import errors, blueprint assertions, tracked-history scans and browser failures. Do not expand this chart to repair the latter two or claim a whole-suite pass from F11.
- **Q4:** If a nested isolated run stalls, inspect its own process tree before assigning a regression. History records Bun zombie-child stalls; none was established here. Isolation also does not solve state sharing between tests inside one file.

Relevant existing history: `2026-09-26-bun-test-shared-process-ordering.md`, `2026-09-28-operator-photos-repo-root-cache.md`, `2026-10-10-env-cwd-guard-vs-in-process-pins.md`, `2026-10-17-bun-multifile-env-race.md`, `2026-10-08-bun-test-isolate-zombie-stall.md` under `learnings/history/`.

Recommendation: **O1 + O6**. If A chooses shared-mode support, scope a fixture-root lifecycle repair starting with **O3**, not two independent product fixes for phase resolution and schema paths.
