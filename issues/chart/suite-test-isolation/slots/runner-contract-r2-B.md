# Blind notes B: runner-contract round 2

Q1/Carries only. No A notes, Findings or merged file read. All new probes were free, on a detached scratch worktree at `cbc1a8d3ba`, Bun 1.4.4. No tracked files changed in the working repo.

## Q1

**Pick 1d.** Keep `--isolate`. Restore pool-parity's env with its existing `project.cleanup()`. Make cached root selection follow changed/restored `CLAUDE_PROJECT_DIR`, and make `claudeDir()` consult that selection before returning. Keep explicit `setRepoRootOverride` ahead of ambient env until reset. Two independent fixture owners now demonstrate the same cache/input mismatch. Fixing that mismatch removes the repeated manual-reset obligation rather than adding it at each producer.

Cost: a production path-helper behavior change, so root/Claude-root coherence, override precedence and checkout refusal need focused proof. Root selection can now expose env/CWD mismatches previously hidden by a warmed cache. This is not a promise of safe arbitrary repo switching across every other module cache, or green plain shared runs repo-wide.

Rejected:

- **1a:** Can repair the known fixtures, but every bind/restore site must remember cache invalidation. The reshaped Question already demonstrates a missed second site. Keeps this failure class available to the next fixture or in-process caller.
- **1b:** Leaves both the unrestored env and stale cache/input mismatch. Existing isolation limits exposure but does not repair the demonstrated producers.
- **1c:** Requires a repo-wide shared-run contract and fixture migration. 1d fixes the named helper's cache semantics without that wider promise.

## Evidence

- **E6 — better-than-training; current Q1, 2026-11-08:** A reports that pool cleanup clears the original ten failures but exposes three batch-admission assertions; a reset only in the live-plan test misses its helper. Treat those full-run results as supplied evidence, not B reruns.
- **E7 — better-than-training; inspected code, 2026-11-08:** `repo-paths/index.ts` returns cached roots before reading env; `claudeDir` independently returns its old cached directory. `prepare-briefs-live-plan.test.ts` and `live-plan-run.ts` each bind env/CWD and restore them in `finally`, with no root-cache reset. Pool-parity never restores env. These are different ownership failures requiring both parts of 1d.
- **E8 — better-than-training; scratch prototype, measured 2026-11-08:** Only two tracked scratch files changed: pool-parity uses `project.cleanup()`; repo-paths compares the current env value before cache reuse, keeps override precedence, and removes `claudeDir`'s bypass. No live-plan fixture edits. `bun test prepare-briefs-live-plan.test.ts batch-admission.test.ts` at their actual content-test paths: **13 pass, 0 fail**, exit 0. Plain shared pool-parity followed by batch-admission, writer-handoff-no-layout-key, rework-content-review and all three v2 files: **44 pass, 0 fail**, exit 0. Those seven files exercise all original victims, not the entire four-directory suite.
- **E9 — better-than-training; scratch probes, measured 2026-11-08:** Existing `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts`: **7 pass**. Together with three temporary tests for env change/restore through `claudeDir`, env deletion, and override precedence after a warmed cache/across env changes/until reset: **10 pass, 0 fail**, exit 0. The existing tests cover the foreign-checkout guard and explicit override across foreign CWD.
- **E10 — better-than-training; caller inspection and free parser probe, 2026-11-08:** `phase-actor.ts/withRepoRootOverride` and `run-unit-outcome-proof.ts` use explicit overrides for deliberate foreign-checkout reads. `run-log-facts-proof.ts` instead sets consumer env without changing CWD. With an explicitly warmed root, its real log-parser path succeeds at baseline but throws the existing checkout-mismatch error under the prototype. Without that artificial warmup, **baseline also throws**. Thus this identifies order-dependent behavior, not a demonstrated new regression in that driver. No paid proof session ran. No inspected valid caller established a requirement to retain the old root after env changes.
- **E11 — better-than-training; retained lesson evidence, read 2026-11-08:** `2026-09-28-operator-photos-repo-root-cache.md` names both reset-at-assignment and key-by-env alternatives. `2026-10-10-env-cwd-guard-vs-in-process-pins.md` distinguishes ambient fixture pins, which need matching CWD, from deliberate reads, which use explicit overrides. These support preserving the existing guard rather than weakening it for 1d.

## Pitfalls and removal

- **R6:** Update `detectRepoRoot` but let `claudeDir` return its old value first. Remove the independent bypass or derive its result from the current selected root. Test `claudeDir` as the first read after env restoration.
- **R7:** Implement env changes by calling `resetRepoRootCache()` internally, thereby clearing an explicit override. Keep override ownership separate and precedence intact. Test a warmed root, then an override, then env changes, then explicit reset.
- **R8:** Broaden the key to CWD or dynamically changing `CLAUDE_PATH` without a requirement. Keep 1d scoped to project-env transitions and existing fallback semantics. Ordinary lookups with unchanged env still reuse the cache.
- **R9:** Hide a newly observed checkout refusal to preserve a warm-cache accident. Keep the guard. A legitimate foreign-root read should use the existing explicit override; fixture env pins should seat CWD correctly. The log-facts proof's cold failure is pre-existing, so do not attach an unrelated driver repair without evidence that this change causes one.
- **R10:** Assume cache coherence can restore an env variable that its owner never restored. Retain pool-parity's `project.cleanup()` even after keying the cache. Keep full-suite/browser results separate from E8/E9.

Unasked **U3:** Does any caller intentionally require a stable selected root while ambient env changes? In the inspected code, the named mechanism for that requirement is `setRepoRootOverride`, not cache staleness. Preserve it and investigate any contrary caller with a free isolated probe before adding scope.

Unasked **U4:** Must all other root-dependent registries follow env changes too? No such guarantee is established here. Bound the leaf's contract to repo/Claude-root selection and the demonstrated victims. Do not turn 1d into a general in-process multi-repo context redesign.
